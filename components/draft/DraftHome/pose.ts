/**
 * The designer, as numbers: a puppet facing us, standing on y = 0. One unit is
 * about a 280th of his height.
 */
export type Mouth = "smile" | "work" | "oh" | "scream";
export type Pose = {
  /** Where the pen's point is. */
  tip: readonly [number, number];
  /** The whole body tipping towards the work, degrees. */
  lean: number;
  /** Hips along, and down. */
  hip: readonly [number, number];
  /** How far his working-side foot has stepped out. */
  step: number;
  head: number;
  /** His face turned to the work (1) or away, and up (-1) or down (1). */
  turn: number;
  nod: number;
  /** Where his eyes are, the same way round. */
  look: readonly [number, number];
  /** 0 as he is, 1 shut. */
  blink: number;
  /** 0 as he is, 1 as wide as they go. */
  wide: number;
  mouth: Mouth;
  /** The hand that is not drawing: 0 in his pocket, 1 up in the air. */
  raise: number;
  /** Which way the raised hand tips, degrees. */
  wave: number;
  /** 0 standing, 1 arms and legs all over the place. */
  flail: number;
  /** Runs while flailing, in seconds. */
  time: number;
};

export const REST: Pose = {
  tip: [108, -48], lean: 0, hip: [0, 0], step: 0, head: 0, turn: 0, nod: 0, look: [0, 0],
  blink: 0, wide: 0, mouth: "smile", raise: 0, wave: 0, flail: 0, time: 0,
};

type P = readonly [number, number];
const rad = Math.PI / 180;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const r1 = (n: number) => Math.round(n * 10) / 10;
const at = ([x, y]: P) => `${r1(x)} ${r1(y)}`;
const between = (a: P, b: P, t: number): P => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
const angle = (a: P, b: P) => Math.atan2(b[1] - a[1], b[0] - a[0]) / rad;

const HIP: P = [0, -90];
/** The bottom of his neck. */
export const COLLAR: P = [0, -172];
const SHOULDER: P = [23, -160];
const SHOULDER_2: P = [-25, -160];
const UPPER = 42;
const FORE = 38;
const THIGH = 38;
const SHIN = 37.5;

/** Two bones from `a` towards `b`. Stops at full stretch. */
function limb(a: P, b: P, l1: number, l2: number, bend: 1 | -1) {
  const want = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const d = Math.min(want, (l1 + l2) * 0.996);
  const base = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const k = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const mid: P = [a[0] + Math.cos(base + k * bend) * l1, a[1] + Math.sin(base + k * bend) * l1];
  const end: P = [a[0] + Math.cos(base) * d, a[1] + Math.sin(base) * d];
  return { mid, end };
}

/** A limb with some shape to it: three widths, curved through the middle. */
function taper(a: P, m: P, b: P, w: readonly [number, number, number]) {
  const n = (p: P, q: P): P => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
  };
  const [n1, n2, n3] = [n(a, m), n(a, b), n(m, b)];
  const off = (p: P, v: P, k: number): P => [p[0] + v[0] * k, p[1] + v[1] * k];
  const through = (p: P, c: P, q: P): P => [2 * c[0] - (p[0] + q[0]) / 2, 2 * c[1] - (p[1] + q[1]) / 2];
  const side = (s: 1 | -1) => [off(a, n1, w[0] * s), off(m, n2, w[1] * s), off(b, n3, w[2] * s)] as const;
  const [l1, l2, l3] = side(1);
  const [k1, k2, k3] = side(-1);
  return {
    d: `M${at(l1)}Q${at(through(l1, l2, l3))} ${at(l3)}L${at(k3)}Q${at(through(k3, k2, k1))} ${at(k1)}Z`,
    /** The side the light does not reach. */
    shade: `M${at(l1)}Q${at(through(l1, l2, l3))} ${at(l3)}L${at(between(l3, k3, 0.3))}Q${at(
      through(between(l3, k3, 0.3), between(l2, k2, 0.36), between(l1, k1, 0.3)),
    )} ${at(between(l1, k1, 0.3))}Z`,
  };
}

/** Every attribute the drawing needs for a pose. */
export function figure(p: Pose) {
  const sway = p.lean * rad;
  const hip: P = [HIP[0] + p.hip[0], HIP[1] + p.hip[1]];
  /** From his body, upright at the origin, to where it is. */
  const out = ([x, y]: P): P => [
    hip[0] + x * Math.cos(sway) - (y - HIP[1]) * Math.sin(sway),
    hip[1] + x * Math.sin(sway) + (y - HIP[1]) * Math.cos(sway),
  ];
  const f = p.flail;
  const w1 = Math.sin(p.time * 23);
  const w2 = Math.sin(p.time * 21 + 2);

  /* The pen's point is where it was asked to be, always, and the pen lies from
     there through his hand. At full stretch his grip slides back along the
     barrel, which is what you would do. */
  const s1 = out(SHOULDER);
  const d = Math.hypot(p.tip[0] - s1[0], p.tip[1] - s1[1]);
  const want = between(p.tip, s1, Math.min(1, 98 / d));
  const hold: P = [want[0], want[1] + 12];
  const up: P = [s1[0] + 50 + w1 * 8, s1[1] - 50 - w1 * 16];
  const arm = limb(s1, between(hold, up, f), UPPER, FORE, f > 0.5 ? 1 : 1);

  const s2 = out(SHOULDER_2);
  const pocket = out([-25, -86]);
  const high: P = [s2[0] - 42, s2[1] - 40];
  const up2: P = [s2[0] - 52 - w2 * 8, s2[1] - 46 + w2 * 16];
  const arm2 = limb(s2, between(between(pocket, high, p.raise), up2, f), UPPER, FORE, p.raise > 0.32 || f > 0.4 ? -1 : 1);

  const k1 = f * Math.sin(p.time * 25);
  const lift = Math.sin(Math.min(1, Math.max(0, p.step)) * Math.PI) * 5;
  const foot1: P = [15 + p.step * 34 + f * 20 + k1 * 10, -11 - lift - f * 16 - k1 * 16];
  const foot2: P = [-15 + p.step * 12 - f * 20 + k1 * 10, -11 - f * 16 + k1 * 16];
  const h1: P = [hip[0] + 9.5, hip[1] + 4];
  const h2: P = [hip[0] - 9.5, hip[1] + 4];
  const leg1 = limb(h1, foot1, THIGH, SHIN, -1);
  const leg2 = limb(h2, foot2, THIGH, SHIN, 1);
  const widths = [12, 9.8, 9.4] as const;
  const shoe = (leg: { mid: P; end: P }, flip: 1 | -1) =>
    `translate(${at(leg.end)}) rotate(${r1((angle(leg.mid, leg.end) - 90) * (0.25 + f * 0.75))}) scale(${flip} 1)`;

  const t1 = taper(h1, leg1.mid, leg1.end, widths);
  const t2 = taper(h2, leg2.mid, leg2.end, widths);
  const f1 = taper(arm.mid, between(arm.mid, arm.end, 0.4), arm.end, [6.6, 6.8, 4.6]);
  const f2 = taper(arm2.mid, between(arm2.mid, arm2.end, 0.4), arm2.end, [6.4, 6.6, 4.5]);
  const nib = Math.atan2(p.tip[1] - arm.end[1], p.tip[0] - arm.end[0]) / rad;
  const wrist2 = angle(arm2.mid, arm2.end);
  const e = Math.max(0.08, (1 - p.blink) * (1 + p.wide * 0.75));

  return {
    d: {
      leg1: t1.d, leg1s: t1.shade, leg2: t2.d, leg2s: t2.shade,
      fore1: f1.d, fore1s: f1.shade, fore2: f2.d, fore2s: f2.shade,
    },
    transform: {
      shoe1: shoe(leg1, 1),
      shoe2: shoe(leg2, -1),
      body: `translate(${at(hip)}) rotate(${r1(p.lean)}) translate(${-HIP[0]} ${-HIP[1]})`,
      head: `translate(${COLLAR[0]} ${COLLAR[1]}) rotate(${r1(p.head - p.lean * 0.6)})`,
      sleeve1: `translate(${at(s1)}) rotate(${r1(angle(s1, arm.mid))})`,
      sleeve2: `translate(${at(s2)}) rotate(${r1(angle(s2, arm2.mid))})`,
      pen: `translate(${at(p.tip)}) rotate(${r1(nib)})`,
      grip: `translate(${at(arm.end)}) rotate(${r1(nib)})`,
      open1: `translate(${at(arm.end)}) rotate(${r1(angle(arm.mid, arm.end))})`,
      open2: `translate(${at(arm2.end)}) rotate(${r1(wrist2 + p.wave)}) scale(1 -1)`,
      hair: `translate(${r1(p.turn * 7)} ${r1(p.nod * 3)})`,
      features: `translate(${r1(p.turn * 30)} ${r1(p.nod * 20)})`,
      glasses: `translate(${r1(p.turn * 5)} ${r1(p.nod * 4 - p.wide * 9)})`,
      eye1: `translate(${r1(399 + p.look[0] * 2)} 566) scale(1 ${r1(e * 100) / 100})`,
      eye2: `translate(${r1(536 + p.look[0] * 2)} 561) scale(1 ${r1(e * 100) / 100})`,
      iris1: `translate(${r1(p.look[0] * 13)} ${r1(p.look[1] * 4)})`,
      iris2: `translate(${r1(p.look[0] * 13)} ${r1(p.look[1] * 4)})`,
    },
    show: {
      grip: f < 0.05, open1: f >= 0.05, open2: p.raise > 0.3 || f > 0.3,
      smile: p.mouth === "smile", work: p.mouth === "work", oh: p.mouth === "oh", scream: p.mouth === "scream",
    },
  };
}
export type Figure = ReturnType<typeof figure>;
