/* The game's own ball, rim and net, from its rules engine (packages/sim in the
   Hoops repo: physics.ts, constants.ts, step.ts; the net is render/hoop.ts).
   Metres and seconds, baseline at z = 0. Kept to what one shot at one basket
   needs. The numbers are the game's, so a shot here comes off the iron the way
   it does there. */

export type V3 = [number, number, number];
export type Ball = { p: V3; v: V3; w: V3 };
export type Hit = "floor" | "board" | "rim";

const G = 9.81;
const DRAG = 0.0205;
const MAGNUS = 0.0035;
export const BALL_R = 0.12;
export const RIM = { x: 0, y: 3.05, z: 1.575, r: 0.225, tube: 0.012 } as const;

type Box = readonly [number, number, number, number, number, number];
/** x0, x1, y0, y1, z0, z1. */
export const BOARD: Box = [-0.9, 0.9, 2.9, 3.95, 1.15, 1.2];
export const BASE: Box = [-0.5, 0.5, 0, 0.9, -2, -0.6];
export const POLE: Box = [-0.17, 0.17, 0, 3.9, -1.17, -0.83];
const ARM: Box = [-0.08, 0.08, 3.62, 3.8, -1, 1.15];
const BRACKET: Box = [-0.07, 0.07, 3, 3.07, 1.2, RIM.z - RIM.r - 0.005];

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function fly(b: Ball, dt: number) {
  const { p, v, w } = b;
  const s = Math.hypot(...v);
  const ax = -DRAG * s * v[0] + MAGNUS * (w[1] * v[2] - w[2] * v[1]);
  const ay = -G - DRAG * s * v[1] + MAGNUS * (w[2] * v[0] - w[0] * v[2]);
  const az = -DRAG * s * v[2] + MAGNUS * (w[0] * v[1] - w[1] * v[0]);
  v[0] += ax * dt;
  v[1] += ay * dt;
  v[2] += az * dt;
  for (let i = 0; i < 3; i++) {
    p[i] += v[i] * dt;
    w[i] *= 1 - 0.04 * dt;
  }
}

/** A hollow ball meeting a surface: bounce `e`, grip `mu`. Returns how hard. */
function touch(b: Ball, n: V3, e: number, mu: number): number {
  const { v, w } = b;
  const vn = v[0] * n[0] + v[1] * n[1] + v[2] * n[2];
  if (vn >= 0) return 0;
  const j = -(1 + (-vn < 0.35 ? 0 : e)) * vn;
  const u: V3 = [
    v[0] - vn * n[0] - BALL_R * (w[1] * n[2] - w[2] * n[1]),
    v[1] - vn * n[1] - BALL_R * (w[2] * n[0] - w[0] * n[2]),
    v[2] - vn * n[2] - BALL_R * (w[0] * n[1] - w[1] * n[0]),
  ];
  for (let i = 0; i < 3; i++) v[i] += n[i] * j;
  const slip = Math.hypot(...u);
  if (slip > 1e-5) {
    const t = Math.min(slip / 2.5, mu * j);
    const d: V3 = [u[0] / slip, u[1] / slip, u[2] / slip];
    const k = (t * 1.5) / BALL_R;
    for (let i = 0; i < 3; i++) v[i] -= d[i] * t;
    w[0] += (n[1] * d[2] - n[2] * d[1]) * k;
    w[1] += (n[2] * d[0] - n[0] * d[2]) * k;
    w[2] += (n[0] * d[1] - n[1] * d[0]) * k;
  }
  return -vn;
}

function against(b: Ball, q: Box, e: number, mu: number): number {
  const c: V3 = [
    clamp(b.p[0], q[0], q[1]),
    clamp(b.p[1], q[2], q[3]),
    clamp(b.p[2], q[4], q[5]),
  ];
  const n: V3 = [b.p[0] - c[0], b.p[1] - c[1], b.p[2] - c[2]];
  const d = Math.hypot(...n);
  if (d >= BALL_R || d < 1e-6) return 0;
  for (let i = 0; i < 3; i++) {
    n[i] /= d;
    b.p[i] = c[i] + n[i] * BALL_R;
  }
  return touch(b, n, e, mu);
}

/** Everything there is to hit, and what the net does to a ball inside it. */
export function meet(b: Ball, heard: (what: Hit, speed: number) => void) {
  const { p, v } = b;
  let hit = 0;
  if (p[1] < BALL_R) {
    p[1] = BALL_R;
    hit = touch(b, [0, 1, 0], 0.8, 0.55);
    if (hit > 0.4) heard("floor", hit);
    else {
      v[0] *= 0.997;
      v[2] *= 0.997;
    }
  }
  hit = against(b, BOARD, 0.62, 0.3);
  if (hit > 0.15) heard("board", hit);
  hit = Math.max(against(b, ARM, 0.4, 0.4), against(b, POLE, 0.35, 0.5), against(b, BASE, 0.3, 0.6));
  if (hit > 0.15) heard("board", hit * 0.6);
  hit = against(b, BRACKET, 0.4, 0.3);
  if (hit > 0.15) heard("rim", hit);

  // The ring: its closest point, and the tube round it.
  const dx = p[0] - RIM.x;
  const dz = p[2] - RIM.z;
  const out = Math.hypot(dx, dz);
  const reach = BALL_R + RIM.tube;
  if (Math.abs(p[1] - RIM.y) < reach && Math.abs(out - RIM.r) < reach) {
    const k = out > 1e-6 ? RIM.r / out : 0;
    const q: V3 = [RIM.x + dx * k, RIM.y, RIM.z + dz * k];
    const n: V3 = [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
    const d = Math.hypot(...n);
    if (d < reach && d > 1e-6) {
      for (let i = 0; i < 3; i++) {
        n[i] /= d;
        p[i] = q[i] + n[i] * reach;
      }
      // Soft touches roll and die; hard ones kick long.
      const into = -(v[0] * n[0] + v[1] * n[1] + v[2] * n[2]);
      const e = 0.56 * clamp(0.85 + 0.15 * (into / 1.2), 0.85, 1) + 0.06 * clamp((into - 4.5) / 3, 0, 1);
      hit = touch(b, n, e, 0.32);
      if (hit > 0.1) heard("rim", hit);
    }
  }

  if (p[1] < RIM.y && p[1] > RIM.y - 0.48 && out < 0.2) {
    v[0] = v[0] * 0.9874 - dx * 0.125;
    v[2] = v[2] * 0.9874 - dz * 0.125;
    v[1] *= 0.996;
  }
}

/** The speed, at an angle, that drops the ball through a point: found by
 *  throwing it, since the air and the spin are in the way of a formula. */
export function launch(from: V3, to: V3, degrees: number, spin: number): { v: V3; w: V3 } {
  const dx = to[0] - from[0];
  const dz = to[2] - from[2];
  const far = Math.hypot(dx, dz) || 0.01;
  const ux = dx / far;
  const uz = dz / far;
  const c = Math.cos((degrees * Math.PI) / 180);
  const s = Math.sin((degrees * Math.PI) / 180);
  const thrown = (speed: number): { v: V3; w: V3 } => ({
    v: [ux * speed * c, speed * s, uz * speed * c],
    w: [-uz * spin, 0, ux * spin],
  });
  let lo = 2;
  let hi = 20;
  for (let i = 0; i < 22; i++) {
    const mid = (lo + hi) / 2;
    const b: Ball = { p: [...from], ...thrown(mid) };
    while (b.v[1] > 0 || b.p[1] > to[1]) {
      fly(b, 1 / 240);
      if (b.p[1] < 0) break;
    }
    if ((b.p[0] - from[0]) * ux + (b.p[2] - from[2]) * uz > far) hi = mid;
    else lo = mid;
  }
  return thrown((lo + hi) / 2);
}

/** A lob that is at a point in `T` seconds, and turning a little. */
export function lob(from: V3, to: V3, T: number): { v: V3; w: V3 } {
  const v: V3 = [
    (to[0] - from[0]) / T,
    (to[1] - from[1] + 0.5 * G * T * T) / T,
    (to[2] - from[2]) / T,
  ];
  const w: V3 = [-6, 0, 2];
  const n = Math.round(T * 240);
  for (let k = 0; k < 4; k++) {
    const b: Ball = { p: [...from], v: [...v], w: [...w] };
    for (let i = 0; i < n; i++) fly(b, T / n);
    for (let i = 0; i < 3; i++) v[i] += (to[i] - b.p[i]) / T;
  }
  return { v, w };
}

/* --- The net: a cloth of cords, which only looks ------------------------- */

export const CORDS = 14;
const ROWS = 6;
const WIDE = [RIM.r - 0.004, 0.205, 0.185, 0.168, 0.155, 0.145];
const DOWN = [0, 0.09, 0.18, 0.27, 0.36, 0.44];

export class Net {
  readonly at = new Float64Array(CORDS * ROWS * 3);
  private readonly was = new Float64Array(CORDS * ROWS * 3);
  private readonly ropes: [number, number, number][] = [];
  /** What is drawn, as pairs of knots. */
  readonly cords: [number, number][] = [];
  private last: V3 = [99, 99, 99];
  private awake = 0;

  constructor() {
    const { at } = this;
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < CORDS; c++) {
        const a = (c / CORDS) * Math.PI * 2 + (r % 2) * (Math.PI / CORDS);
        const i = (r * CORDS + c) * 3;
        at[i] = RIM.x + Math.cos(a) * WIDE[r];
        at[i + 1] = RIM.y - DOWN[r];
        at[i + 2] = RIM.z + Math.sin(a) * WIDE[r];
      }
    this.was.set(at);
    const id = (r: number, c: number) => r * CORDS + ((c + CORDS) % CORDS);
    const len = (a: number, b: number) =>
      Math.hypot(at[a * 3] - at[b * 3], at[a * 3 + 1] - at[b * 3 + 1], at[a * 3 + 2] - at[b * 3 + 2]);
    for (let r = 0; r < ROWS - 1; r++)
      for (let c = 0; c < CORDS; c++) {
        const a = id(r, c);
        for (const b of [id(r + 1, c), id(r + 1, r % 2 ? c + 1 : c - 1)]) {
          this.ropes.push([a, b, len(a, b)]);
          this.cords.push([a, b]);
        }
        if (r) this.ropes.push([a, id(r, c + 1), len(a, id(r, c + 1)) * 1.02]);
      }
    // Hang it before anybody sees it.
    for (let i = 0; i < 240; i++) this.settle();
  }

  private settle() {
    this.awake = 1;
    this.step(1 / 120, null);
  }

  step(dt: number, ball: V3 | null) {
    const { at, was } = this;
    const near =
      !!ball &&
      Math.hypot(ball[0] - RIM.x, ball[2] - RIM.z) < 0.5 &&
      ball[1] > RIM.y - 0.7 &&
      ball[1] < RIM.y + 0.2;
    if (near) this.awake = 2.5;
    if (this.awake <= 0) return;
    this.awake -= dt;

    const fall = G * dt * dt;
    for (let i = CORDS * 3; i < at.length; i += 3) {
      const v = [at[i] - was[i], at[i + 1] - was[i + 1], at[i + 2] - was[i + 2]];
      const k = 0.97 / (1 + 4 * Math.hypot(v[0], v[1], v[2]));
      for (let j = 0; j < 3; j++) {
        was[i + j] = at[i + j];
        at[i + j] += v[j] * k;
      }
      at[i + 1] -= fall;
    }

    const m: V3 = ball ? [ball[0] - this.last[0], ball[1] - this.last[1], ball[2] - this.last[2]] : [0, 0, 0];
    const moved = Math.hypot(...m) < 0.3;
    this.last = ball ? [...ball] : [99, 99, 99];

    const soft = 1 - Math.pow(0.45, 1 / 6);
    for (let round = 0; round < 6; round++) {
      for (const [a, b, L] of this.ropes) {
        const ia = a * 3;
        const ib = b * 3;
        const dx = at[ib] - at[ia];
        const dy = at[ib + 1] - at[ia + 1];
        const dz = at[ib + 2] - at[ia + 2];
        const d = Math.hypot(dx, dy, dz) || 1e-6;
        if (d <= L) continue;
        const most = L * 1.22;
        const pull = d > most ? (d - most) / d + ((most - L) / d) * soft : ((d - L) / d) * soft;
        // The top row is tied to the iron.
        const wa = a < CORDS ? 0 : b < CORDS ? 1 : 0.5;
        const wb = b < CORDS ? 0 : a < CORDS ? 1 : 0.5;
        at[ia] += dx * pull * wa;
        at[ia + 1] += dy * pull * wa;
        at[ia + 2] += dz * pull * wa;
        at[ib] -= dx * pull * wb;
        at[ib + 1] -= dy * pull * wb;
        at[ib + 2] -= dz * pull * wb;
      }
      if (!near || !ball) continue;
      for (let i = CORDS * 3; i < at.length; i += 3) {
        const n = [at[i] - ball[0], at[i + 1] - ball[1], at[i + 2] - ball[2]];
        const d = Math.hypot(n[0], n[1], n[2]);
        const r = BALL_R + 0.012;
        if (d >= r || d < 1e-6) continue;
        // Pushed out of the way, keeping some of the push; and dragged along.
        const along = (m[0] * n[0] + m[1] * n[1] + m[2] * n[2]) / d;
        for (let j = 0; j < 3; j++) {
          const push = ball[j] + (n[j] / d) * r - at[i + j];
          at[i + j] += push;
          was[i + j] += push * 0.55;
          if (!round && moved) at[i + j] += (m[j] - along * (n[j] / d)) * 0.4;
        }
      }
    }
  }
}
