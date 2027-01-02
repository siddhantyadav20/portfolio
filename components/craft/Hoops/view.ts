import { BALL_R, BASE, BOARD, POLE, RIM, type Ball, type Net, type V3 } from "./ball";

/* The camera the picture was taken with, and drawing into that picture.
   hoops-gym.webp is the game's own practice court with nobody on it, so a point
   on the court and a pixel of the picture are the same thing. Pixels here are
   the picture's, 1318 by 1017. */

export const PLATE = { w: 1318, h: 1017 } as const;

const EYE: V3 = [4.6, 0.85, 12.9];
const LOOK: V3 = [-0.3, 2.45, 7];
const LENS = PLATE.h / 2 / Math.tan((22.5 * Math.PI) / 180);
/** Where the lens points: the picture is a crop of a wider one. */
const MID = [659.5, 508.5] as const;

const unit = (v: V3): V3 => {
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const INTO = unit([LOOK[0] - EYE[0], LOOK[1] - EYE[1], LOOK[2] - EYE[2]]);
const RIGHT = unit(cross(INTO, [0, 1, 0]));
const UP = cross(RIGHT, INTO);

/** x, y in the picture, and how far away. */
export function see(p: ArrayLike<number>, i = 0): V3 {
  const d: V3 = [p[i] - EYE[0], p[i + 1] - EYE[1], p[i + 2] - EYE[2]];
  const far = dot(d, INTO);
  return [MID[0] + (dot(d, RIGHT) * LENS) / far, MID[1] - (dot(d, UP) * LENS) / far, far];
}

/* --- The ball, lit by the windows ---------------------------------------- */

const SUN = unit([-1, 0.66, 0.4]);
const sun: V3 = [dot(SUN, RIGHT), dot(SUN, UP), -dot(SUN, INTO)];

/** Which way up the ball is: three rows, its own axes in the court's. */
export type Turn = [V3, V3, V3];
export const upright = (): Turn => [
  [0.86, 0.3, -0.41],
  [-0.2, 0.94, 0.27],
  [0.47, -0.15, 0.87],
];

export function spin(t: Turn, w: V3, dt: number) {
  for (const row of t) {
    const d = cross(w, row);
    for (let i = 0; i < 3; i++) row[i] += d[i] * dt;
  }
  // Kept square, or it slowly turns into an egg.
  t[0] = unit(t[0]);
  t[2] = unit(cross(t[0], t[1]));
  t[1] = cross(t[2], t[0]);
}

const smooth = (a: number, b: number, v: number) => {
  const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** The haze the sun hangs in front of the windows: how much of it is between. */
const haze = (x: number, y: number) =>
  0.42 * Math.exp(-(((x - 400) / 230) ** 2)) * smooth(250, 420, y) * (1 - smooth(560, 800, y));

export class Leather {
  private readonly canvas = document.createElement("canvas");
  private readonly ctx = this.canvas.getContext("2d", { willReadFrequently: true })!;

  /** Paint it `r` pixels in radius, and hand it back with its half width. */
  paint(r: number, turn: Turn, x: number, y: number) {
    const half = Math.ceil(r) + 1;
    const n = half * 2;
    if (this.canvas.width !== n) this.canvas.width = this.canvas.height = n;
    const image = this.ctx.createImageData(n, n);
    const seam = Math.max(0.045, 0.75 / r);
    const fog = haze(x, y);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5 - half) / r;
        const v = -(j + 0.5 - half) / r;
        const q = Math.hypot(u, v);
        const cover = Math.min(1, Math.max(0, (1 - q) * r + 0.5));
        if (!cover) continue;
        const z = Math.sqrt(Math.max(0, 1 - q * q));
        const N: V3 = [
          RIGHT[0] * u + UP[0] * v - INTO[0] * z,
          RIGHT[1] * u + UP[1] * v - INTO[1] * z,
          RIGHT[2] * u + UP[2] * v - INTO[2] * z,
        ];
        const a = dot(N, turn[0]);
        const b = dot(N, turn[1]);
        const c = dot(N, turn[2]);
        const line = Math.min(
          Math.abs(a),
          Math.abs(b),
          Math.abs(Math.hypot(Math.abs(c) - 1.25, b) - 0.82),
        );
        const ink = 1 - smooth(seam * 0.55, seam * 1.25, line);
        const light = 0.44 + 0.75 * Math.max(0, u * sun[0] + v * sun[1] + z * sun[2]) + 0.12 * N[1];
        const edge = 0.35 * Math.pow(1 - z, 3);
        const k = (j * n + i) * 4;
        const paint = (leather: number, black: number, air: number) => {
          const lit = (leather + (black - leather) * ink * 0.86) * (light + edge);
          return Math.min(255, lit + (air - lit) * fog);
        };
        image.data[k] = paint(218, 34, 250);
        image.data[k + 1] = paint(98, 18, 232);
        image.data[k + 2] = paint(40, 12, 205);
        image.data[k + 3] = cover * 255;
      }
    this.ctx.putImageData(image, 0, 0);
    return { canvas: this.canvas, half };
  }
}

export const size = (far: number) => (BALL_R * LENS) / far;

/* --- The hoop, in front of the ball or behind it ------------------------- */

/** The net's cords on one side of a distance. */
export function drawNet(c: CanvasRenderingContext2D, net: Net, far: number, front: boolean) {
  c.beginPath();
  for (const [a, b] of net.cords) {
    const p = see(net.at, a * 3);
    const q = see(net.at, b * 3);
    if ((p[2] + q[2]) / 2 < far !== front) continue;
    c.moveTo(p[0], p[1]);
    c.lineTo(q[0], q[1]);
  }
  c.lineWidth = 1.25;
  c.strokeStyle = "rgb(242 240 234 / 0.86)";
  c.stroke();
}

/** The part of the ring nearer than the ball, over it. */
export function drawRing(c: CanvasRenderingContext2D, far: number) {
  c.beginPath();
  let down = false;
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const p = see([RIM.x + Math.cos(a) * RIM.r, RIM.y, RIM.z + Math.sin(a) * RIM.r]);
    if (p[2] < far) {
      if (down) c.lineTo(p[0], p[1]);
      else c.moveTo(p[0], p[1]);
      down = true;
    } else down = false;
  }
  c.lineWidth = 3.4;
  c.lineCap = "round";
  c.strokeStyle = "#b8401c";
  c.stroke();
}

/** What hides a ball that has gone past it: the picture again, cut to shape. */
export function drawInFront(c: CanvasRenderingContext2D, plate: CanvasImageSource, far: number) {
  for (const [box, solid] of [
    [BOARD, 0.72],
    [BASE, 1],
    [POLE, 1],
  ] as const) {
    const middle = see([0, (box[2] + box[3]) / 2, (box[4] + box[5]) / 2]);
    if (middle[2] >= far) continue;
    const at: [number, number][] = [];
    for (const x of [box[0], box[1]])
      for (const y of [box[2], box[3]])
        for (const z of [box[4], box[5]]) at.push(see([x, y, z]).slice(0, 2) as [number, number]);
    c.save();
    c.beginPath();
    hull(at).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.clip();
    c.globalAlpha *= solid;
    c.drawImage(plate, 0, 0, PLATE.w, PLATE.h);
    c.restore();
  }
}

function hull(points: [number, number][]) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: [number, number][]) => {
    const out: [number, number][] = [];
    for (const q of list) {
      for (;;) {
        const [a, b] = out.slice(-2);
        if (!b || (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 0) break;
        out.pop();
      }
      out.push(q);
    }
    return out.slice(0, -1);
  };
  return [...half(p), ...half(p.reverse())];
}

/** A soft dark patch under it, tighter as it comes down. */
export function drawShadow(c: CanvasRenderingContext2D, ball: Ball) {
  const high = ball.p[1] - BALL_R;
  if (high > 2) return;
  const p = see([ball.p[0], 0, ball.p[2]]);
  const r = size(p[2]) * (1 + high * 0.5);
  c.save();
  c.globalAlpha *= 0.42 * (1 - high / 2) ** 2;
  c.translate(p[0], p[1]);
  c.scale(1, 0.22);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 1.25);
  g.addColorStop(0, "#120a04");
  g.addColorStop(1, "transparent");
  c.fillStyle = g;
  c.fillRect(-r * 1.3, -r * 1.3, r * 2.6, r * 2.6);
  c.restore();
}
