/**
 * The designer, as numbers: a small puppet standing on y = 0, facing right.
 * One unit is about a 300th of his height.
 */
export type Pose = {
  /** Where the pen's point is. */
  tip: readonly [number, number];
  /** Which way the pen points, degrees; 0 is to the right, 90 is down. */
  aim: number;
  /** The whole body tipping towards the work, degrees. */
  lean: number;
  head: number;
  /** Degrees the mouth is closed by. 0 is wide open. */
  shut: number;
  /** 0 standing, 1 arms and legs all over the place. */
  flail: number;
  /** Runs while flailing. */
  wave: number;
  /** The pen has been let go of. */
  loose: boolean;
};

export const REST: Pose = {
  tip: [120, -128], aim: -8, lean: 0, head: 0, shut: -18, flail: 0, wave: 0, loose: false,
};

const rad = Math.PI / 180;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const r1 = (n: number) => Math.round(n * 10) / 10;

/** The pen, from the point to where the hand holds it. */
export const GRIP = 88;
const UPPER = 53;
const FORE = 53;

const HIP = [0, -108] as const;
const NECK = [6, -196] as const;
const NEAR = [2, -184] as const;
const FAR = [16, -183] as const;

/** Two bones from `a` towards `b`, bending down. Stops at full stretch. */
function limb(a: readonly [number, number], b: readonly [number, number], l1: number, l2: number, bend: 1 | -1) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const want = Math.hypot(dx, dy) || 1;
  const d = Math.min(want, (l1 + l2) * 0.995);
  const base = Math.atan2(dy, dx);
  const k = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const mid = [a[0] + Math.cos(base + k * bend) * l1, a[1] + Math.sin(base + k * bend) * l1] as const;
  const end = [a[0] + Math.cos(base) * d, a[1] + Math.sin(base) * d] as const;
  return { mid, end };
}

const line = (...p: (readonly [number, number])[]) =>
  p.map(([x, y], i) => `${i ? "L" : "M"}${r1(x)} ${r1(y)}`).join("");

const between = (a: readonly [number, number], b: readonly [number, number], t: number) =>
  [mix(a[0], b[0], t), mix(a[1], b[1], t)] as const;

/** Every attribute the drawing needs for a pose. */
export function figure(p: Pose) {
  const sway = p.lean * rad;
  /** From the leaning body to the ground, and back. */
  const out = ([x, y]: readonly [number, number]) =>
    [
      HIP[0] + (x - HIP[0]) * Math.cos(sway) - (y - HIP[1]) * Math.sin(sway),
      HIP[1] + (x - HIP[0]) * Math.sin(sway) + (y - HIP[1]) * Math.cos(sway),
    ] as const;

  const aim = p.aim * rad;
  const shoulder = out(NEAR);
  const back = out(FAR);
  const f = p.flail;
  const w1 = Math.sin(p.wave * 21);
  const w2 = Math.sin(p.wave * 19 + 2);

  const hold = [p.tip[0] - Math.cos(aim) * GRIP, p.tip[1] - Math.sin(aim) * GRIP] as const;
  const up = [shoulder[0] + 96 + w1 * 6, shoulder[1] + 2 + w1 * 24] as const;
  const arm = limb(shoulder, between(hold, up, f), UPPER, FORE, 1);

  // The other hand is on his hip, until it is not.
  const hip = [HIP[0] - 14, HIP[1] - 6] as const;
  const up2 = [back[0] - 96 + w2 * 8, back[1] - 34 - w2 * 34] as const;
  const other = limb(back, between(hip, up2, f), UPPER, FORE, f > 0.5 ? -1 : 1);

  const kick = f * (0.5 + 0.5 * Math.sin(p.wave * 24));
  const kick2 = f * (0.5 - 0.5 * Math.sin(p.wave * 24));
  const legA = limb([HIP[0] - 8, HIP[1]], [-20 - kick * 34, -14 - f * 14 - kick * 26], 49, 49, -1);
  const legB = limb([HIP[0] + 9, HIP[1]], [21 + kick2 * 40, -14 - f * 14 - kick2 * 26], 49, 49, -1);
  const foot = (leg: { mid: readonly [number, number]; end: readonly [number, number] }) => {
    const a = Math.atan2(leg.end[1] - leg.mid[1], leg.end[0] - leg.mid[0]) - Math.PI / 2;
    return `translate(${r1(leg.end[0])} ${r1(leg.end[1])}) rotate(${r1((a * f) / rad)})`;
  };

  /* The point is where it was asked to be, always, and the pen lies from there
     through his hand. At full stretch his grip slides back along the barrel,
     which is what you would do. */
  const pen = p.loose
    ? null
    : `translate(${r1(p.tip[0])} ${r1(p.tip[1])}) rotate(${r1(
        Math.atan2(p.tip[1] - arm.end[1], p.tip[0] - arm.end[0]) / rad,
      )})`;

  return {
    legA: line([HIP[0] - 8, HIP[1]], legA.mid, legA.end),
    legB: line([HIP[0] + 9, HIP[1]], legB.mid, legB.end),
    footA: foot(legA),
    footB: foot(legB),
    body: `rotate(${r1(p.lean)} ${HIP[0]} ${HIP[1]})`,
    head: `translate(${NECK[0]} ${NECK[1]}) rotate(${r1(p.head - p.lean * 0.5)}) scale(0.27)`,
    jaw: r1(p.shut),
    sleeve: line(shoulder, arm.mid, between(arm.mid, arm.end, 0.12)),
    fore: line(arm.mid, arm.end),
    hand: `translate(${r1(arm.end[0])} ${r1(arm.end[1])})`,
    sleeve2: line(back, other.mid, between(other.mid, other.end, 0.12)),
    fore2: line(other.mid, other.end),
    hand2: `translate(${r1(other.end[0])} ${r1(other.end[1])})`,
    pen,
  };
}
export type Figure = ReturnType<typeof figure>;
