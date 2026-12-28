/**
 * The designer, as numbers: a puppet facing us, standing on y = 0. One unit is
 * about a 280th of his height.
 */
export type Mouth = "smile" | "work" | "oh" | "scream";
type P = readonly [number, number];
export type Pose = {
  /** Where the pen's point is, when he is holding it like a pen. */
  tip: P;
  /** The whole body tipping towards the work, degrees. */
  lean: number;
  /** Hips along, and down. */
  hip: P;
  /** How far his working-side foot has stepped out. */
  step: number;
  /** Where his feet are and how they are turned, if not on the floor. His
      right as we see him first. */
  feet?: readonly [P, P];
  tilt?: P;
  /** Where his hands are, if not doing the usual. Same order. */
  hands?: readonly [P, P];
  /** The pen held level in both of them: its middle, and its angle. */
  pole?: { at: P; angle: number };
  head: number;
  /** His face turned to the work (1) or away, and up (-1) or down (1). */
  turn: number;
  nod: number;
  /** Where his eyes are, the same way round. */
  look: P;
  /** 0 as he is, 1 shut. */
  blink: number;
  /** 0 as he is, 1 as wide as they go. */
  wide: number;
  mouth: Mouth;
  /** The hand that is not drawing: 0 by his side, 1 up in the air. */
  raise: number;
  /** Which way the raised hand tips, degrees. */
  wave: number;
  /** 0 standing, 1 arms and legs all over the place. */
  flail: number;
  /** Runs while flailing, in seconds. */
  time: number;
  /** Turned to our right, radians. Only the sculpted one can. */
  yaw?: number;
};

export const REST: Pose = {
  tip: [108, -48], lean: 0, hip: [0, 0], step: 0, head: 0, turn: 0, nod: 0, look: [0, 0],
  blink: 0, wide: 0, mouth: "smile", raise: 0, wave: 0, flail: 0, time: 0,
};

const rad = Math.PI / 180;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const r1 = (n: number) => Math.round(n * 10) / 10;
const at = ([x, y]: P) => `${r1(x)} ${r1(y)}`;
const between = (a: P, b: P, t: number): P => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
const angle = (a: P, b: P) => Math.atan2(b[1] - a[1], b[0] - a[0]) / rad;
const apart = (a: P, b: P) => Math.hypot(b[0] - a[0], b[1] - a[1]);

export const HIP: P = [0, -84];
/** Between his shoulders. */
export const COLLAR: P = [0, -158];
const SHOULDER: P = [25, -143];
const SHOULDER_2: P = [-25, -143];
const UPPER = 38;
const FORE = 40;
const THIGH = 35.3;
const SHIN = 35.3;
/** From the ground to his ankle. */
export const ANKLE = 12;
/** From the middle of the pen, held level, to each hand. */
export const HOLD = 55;

/** Two bones from `a` towards `b`. Stops at full stretch. */
function limb(a: P, b: P, l1: number, l2: number, bend: 1 | -1) {
  const want = apart(a, b) || 1;
  const d = Math.max(Math.abs(l1 - l2) + 6, Math.min(want, (l1 + l2) * 0.998));
  const base = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const k = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const mid: P = [a[0] + Math.cos(base + k * bend) * l1, a[1] + Math.sin(base + k * bend) * l1];
  const end: P = [a[0] + Math.cos(base) * d, a[1] + Math.sin(base) * d];
  return { mid, end };
}

/**
 * A line down the middle of a limb, round at the joint. Cloth and skin are this
 * line at different widths, so a limb is one piece however it bends.
 */
const bone = (a: P, m: P, b: P) => {
  const p = between(m, a, 0.42);
  const q = between(m, b, 0.42);
  return `M${at(a)}L${at(p)}Q${at(m)} ${at(q)}L${at(b)}`;
};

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
  const s1 = out(SHOULDER);
  const s2 = out(SHOULDER_2);

  /* The pen's point is where it was asked to be, always, and the pen lies from
     there through his hand. At full stretch his grip slides back along the
     barrel, which is what you would do. */
  const want = between(p.tip, s1, Math.min(1, 84 / apart(p.tip, s1)));
  const hold: P = [want[0], want[1] + 12];
  const up: P = [s1[0] + 52 + w1 * 8, s1[1] - 46 - w1 * 16];
  const side: P = out([-46, -73]);
  const high: P = [s2[0] - 44, s2[1] - 44];
  const up2: P = [s2[0] - 54 - w2 * 8, s2[1] - 42 + w2 * 16];

  let h1 = between(hold, up, f);
  let h2 = between(between(side, high, p.raise), up2, f);
  let bend1: 1 | -1 = 1;
  let bend2: 1 | -1 = p.raise > 0.32 || f > 0.4 ? -1 : 1;
  if (p.pole) {
    const a = p.pole.angle * rad;
    h1 = [p.pole.at[0] + Math.cos(a) * HOLD, p.pole.at[1] + Math.sin(a) * HOLD];
    h2 = [p.pole.at[0] - Math.cos(a) * HOLD, p.pole.at[1] - Math.sin(a) * HOLD];
    // Elbows out to the sides, above his shoulders or below them.
    bend1 = h1[1] < s1[1] ? 1 : -1;
    bend2 = h2[1] < s2[1] ? -1 : 1;
  } else if (p.hands) {
    [h1, h2] = p.hands;
    // Elbows hang, whichever way the arm is going.
    bend1 = h1[0] >= s1[0] ? 1 : -1;
    bend2 = h2[0] <= s2[0] ? -1 : 1;
  }
  const arm = limb(s1, h1, UPPER, FORE, bend1);
  const arm2 = limb(s2, h2, UPPER, FORE, bend2);

  const k1 = f * Math.sin(p.time * 25);
  const lift = Math.sin(Math.min(1, Math.max(0, p.step)) * Math.PI) * 5;
  const foot1: P = p.feet?.[0] ?? [14 + p.step * 34 + f * 20 + k1 * 10, -ANKLE - lift - f * 16 - k1 * 16];
  const foot2: P = p.feet?.[1] ?? [-14 + p.step * 12 - f * 20 + k1 * 10, -ANKLE - f * 16 + k1 * 16];
  const j1 = out([11, HIP[1] + 2]);
  const j2 = out([-11, HIP[1] + 2]);
  const leg1 = limb(j1, foot1, THIGH, SHIN, -1);
  const leg2 = limb(j2, foot2, THIGH, SHIN, 1);
  const shoe = (leg: { mid: P; end: P }, flip: 1 | -1, tilt?: number) =>
    `translate(${at(leg.end)}) rotate(${r1(tilt ?? (angle(leg.mid, leg.end) - 90) * (0.2 + f * 0.8))}) scale(${flip} 1)`;

  /* The rolled cuff, just past the elbow. */
  const cuff = (m: P, e: P) => `translate(${at(between(m, e, 0.1))}) rotate(${r1(angle(m, e))})`;
  const nib = angle(arm.end, p.tip);
  const e = Math.max(0.06, (1 - p.blink) * (1 + p.wide * 0.28));
  const open = !p.pole && (f >= 0.05 || !!p.hands);
  const drawing = !p.pole && !open;

  return {
    d: {
      leg1: bone(j1, leg1.mid, leg1.end), leg2: bone(j2, leg2.mid, leg2.end),
      fore1: bone(s1, arm.mid, arm.end), fore2: bone(s2, arm2.mid, arm2.end),
      sleeve1: bone(s1, arm.mid, between(arm.mid, arm.end, 0.1)),
      sleeve2: bone(s2, arm2.mid, between(arm2.mid, arm2.end, 0.1)),
    },
    transform: {
      shoe1: shoe(leg1, 1, p.tilt?.[0]),
      shoe2: shoe(leg2, -1, p.tilt?.[1]),
      body: `translate(${at(hip)}) rotate(${r1(p.lean)}) translate(${-HIP[0]} ${-HIP[1]})`,
      head: `translate(${COLLAR[0]} ${COLLAR[1]}) rotate(${r1(p.head - p.lean * 0.6)})`,
      cuff1: cuff(arm.mid, arm.end),
      cuff2: cuff(arm2.mid, arm2.end),
      pen: `translate(${at(p.tip)}) rotate(${r1(nib)})`,
      pole: `translate(${at(p.pole?.at ?? [0, 0])}) rotate(${r1(p.pole?.angle ?? 0)})`,
      grip: `translate(${at(arm.end)}) rotate(${r1(nib)})`,
      open1: `translate(${at(arm.end)}) rotate(${r1(angle(arm.mid, arm.end))})`,
      open2: `translate(${at(arm2.end)}) rotate(${r1(angle(arm2.mid, arm2.end) + p.wave)}) scale(1 -1)`,
      fist1: `translate(${at(arm.end)}) rotate(${r1(p.pole?.angle ?? 0)})`,
      fist2: `translate(${at(arm2.end)}) rotate(${r1(p.pole?.angle ?? 0)}) scale(-1 1)`,
      easy2: `translate(${at(arm2.end)}) rotate(${r1(angle(arm2.mid, arm2.end))})`,
      hair: `translate(${r1(p.turn * 1.6)} ${r1(p.nod * 0.8)})`,
      ears: `translate(${r1(p.turn * -2.6)} ${r1(p.nod * -1.2)})`,
      features: `translate(${r1(p.turn * 6.5)} ${r1(p.nod * 3.6)})`,
      glasses: `translate(${r1(p.turn * 1.2)} ${r1(p.nod * 0.8)})`,
      brows: `translate(0 ${r1(p.wide * -3.6 + p.nod)})`,
      eye1: `translate(-17.500 -48) scale(1 ${r1(e * 100) / 100})`,
      eye2: `translate(17.500 -48) scale(1 ${r1(e * 100) / 100})`,
      iris1: `translate(${r1(p.look[0] * 3.2)} ${r1(p.look[1] * 2.6)}) scale(${r1((1 - p.wide * 0.22) * 100) / 100})`,
      iris2: `translate(${r1(p.look[0] * 3.2)} ${r1(p.look[1] * 2.6)}) scale(${r1((1 - p.wide * 0.22) * 100) / 100})`,
    },
    show: {
      pen: drawing, grip: drawing, open1: open,
      open2: !p.pole && (p.raise > 0.3 || f > 0.3 || !!p.hands),
      easy2: !p.pole && !p.hands && p.raise <= 0.3 && f <= 0.3,
      pole: !!p.pole,
      smile: p.mouth === "smile", work: p.mouth === "work", oh: p.mouth === "oh", scream: p.mouth === "scream",
    },
  };
}
export type Figure = ReturnType<typeof figure>;
