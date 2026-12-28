/**
 * The designer's skeleton. Takes where his hands, feet and head should be and
 * works out all 34 bones, as 3 by 4 matrices for the vertex shader.
 *
 * Units are the drawing's: he is about 280 tall, his feet are at 0, y goes UP
 * and he faces +z. `1` is the side that is on our right when he faces us. The
 * order of the bones, and where the joints are, is shared with
 * scripts/figure/build.mjs, which is where his shape comes from.
 */
export type V3 = readonly [number, number, number];
/** Three columns. */
export type M3 = readonly [V3, V3, V3];

export const BONES = 34;

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V3): V3 => mul(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
export const mix3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export const turn = (m: M3, v: V3): V3 => add(add(mul(m[0], v[0]), mul(m[1], v[1])), mul(m[2], v[2]));
export const times = (a: M3, b: M3): M3 => [turn(a, b[0]), turn(a, b[1]), turn(a, b[2])];
const back = (m: M3): M3 => [
  [m[0][0], m[1][0], m[2][0]],
  [m[0][1], m[1][1], m[2][1]],
  [m[0][2], m[1][2], m[2][2]],
];
export const ONE: M3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
/** About an axis, radians. */
export function about(axis: V3, a: number): M3 {
  const [x, y, z] = unit(axis);
  const c = Math.cos(a);
  const s = Math.sin(a);
  const t = 1 - c;
  return [
    [t * x * x + c, t * x * y + s * z, t * x * z - s * y],
    [t * x * y - s * z, t * y * y + c, t * y * z + s * x],
    [t * x * z + s * y, t * y * z - s * x, t * z * z + c],
  ];
}
/** Turned to our right, then face down, then over to our left. */
export const euler = (yaw: number, pitch: number, roll: number) =>
  times(times(about([0, 1, 0], yaw), about([1, 0, 0], pitch)), about([0, 0, 1], roll));
/** Made square again, for something half way between two others. */
function square(m: M3): M3 {
  const x = unit(m[0]);
  const y = unit(sub(m[1], mul(x, dot(m[1], x))));
  return [x, y, cross(x, y)];
}
export const between = (a: M3, b: M3, t: number) => square([mix3(a[0], b[0], t), mix3(a[1], b[1], t), a[2]]);
/** `x` along `dir`, and `y` as near to `up` as that allows. */
export const facing = (dir: V3, up: V3) => square([dir, up, ONE[2]]);

export type Hand = {
  /** His wrist. */
  at: V3;
  /** Which way his fingers go, and the back of his hand. */
  dir: V3;
  back: V3;
  /** Where his elbow would rather be, from the shoulder. */
  elbow: V3;
  /** 0 flat, 1 a fist. */
  curl: number;
  thumb?: number;
};
export type Foot = { at: V3; turn: M3; knee?: V3 };
export type Body = {
  hips: V3;
  hipsTurn: M3;
  chestTurn: M3;
  headTurn: M3;
  /** How far the top of his hair is behind the rest of it: radians, over and forward. */
  hair: readonly [number, number];
  hands: readonly [Hand, Hand];
  feet: readonly [Foot, Foot];
  /** Right and down, -1 to 1. */
  look: readonly [number, number];
  /** 0 as he is, 1 shut. And 1 as wide as they go. */
  blink: number;
  wide: number;
  /** Up, and tipped towards worried. */
  brow: readonly [number, number];
  /** Where the point is, which way it points, and how long it is. */
  pen: { at: V3; turn: M3; length: number } | null;
};

const HIPS: V3 = [0, 84, 0];
const CHEST: V3 = [0, 104, 0];
export const NECK: V3 = [0, 160, -2];
const HAIR: V3 = [0, 256, -5];
const D: V3 = [Math.cos(0.7), -Math.sin(0.7), 0];
const ARM: M3 = [D, [-D[1], D[0], 0], [0, 0, 1]];
export const SHOULDER: V3 = [25, 143, 0];
const UPPER = 38;
const FORE = 40;
const ELBOW = add(SHOULDER, mul(D, UPPER));
const WRIST = add(ELBOW, mul(D, FORE));
const HIP: V3 = [11, 82, 0];
const KNEE: V3 = [12, 46.7, 0];
const ANKLE: V3 = [13, 12, 0];
const THIGH = Math.hypot(1, 35.3);
const SHIN = Math.hypot(1, 34.7);
const THIGH_0 = facing(sub(KNEE, HIP), [-1, 0, 0]);
const SHIN_0 = facing(sub(ANKLE, KNEE), [-1, 0, 0]);
const EYE: V3 = [18, 215.5, 25.87];
const BROW: V3 = [18, 229, 34];
/** Where something held is, from his wrist, in the hand's own terms. */
export const GRIP: V3 = [19.5, -7.5, 0];

const flip = (v: V3): V3 => [-v[0], v[1], v[2]];
const flipM = (m: M3): M3 => [flip(mul(m[0], -1)), flip(m[1]), flip(m[2])];

/** Two bones to `to`, with the joint out towards `out`. Stops at full stretch. */
function reach(from: V3, to: V3, l1: number, l2: number, out: V3) {
  const way = sub(to, from);
  const want = Math.hypot(...way);
  const d = Math.max(Math.abs(l1 - l2) + 5, Math.min(want, (l1 + l2) * 0.999));
  const t = unit(way);
  const h = unit(sub(out, mul(t, dot(out, t))));
  const a = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const joint = add(from, add(mul(t, Math.cos(a) * l1), mul(h, Math.sin(a) * l1)));
  const end = add(from, mul(t, d));
  const n = cross(t, h);
  return { joint, end, first: facing(sub(joint, from), n), second: facing(sub(end, joint), n) };
}

/** All of it, into `out`. `place` moves the finished figure as one thing. */
export function pose(b: Body, out: Float32Array, place?: { turn: M3; at: V3 }) {
  let n = 0;
  /** What was at `o` is at `at`, and has been turned. */
  const bone = (i: number, m: M3, o: V3, at: V3) => {
    n = i * 12;
    let r = m;
    let t = sub(at, turn(m, o));
    if (place) {
      r = times(place.turn, m);
      t = add(turn(place.turn, t), place.at);
    }
    for (let k = 0; k < 3; k++) {
      out[n + k * 4] = r[0][k];
      out[n + k * 4 + 1] = r[1][k];
      out[n + k * 4 + 2] = r[2][k];
      out[n + k * 4 + 3] = t[k];
    }
  };
  const { hips, hipsTurn, chestTurn, headTurn } = b;
  const inHips = (p: V3) => add(hips, turn(hipsTurn, sub(p, HIPS)));
  const chest = inHips(CHEST);
  const inChest = (p: V3) => add(chest, turn(chestTurn, sub(p, CHEST)));
  const neck = inChest(NECK);
  const inHead = (p: V3) => add(neck, turn(headTurn, sub(p, NECK)));
  bone(0, hipsTurn, HIPS, hips);
  bone(1, chestTurn, CHEST, chest);
  bone(2, headTurn, NECK, neck);
  bone(3, times(headTurn, euler(0, b.hair[1], b.hair[0])), HAIR, inHead(HAIR));

  for (const s of [0, 1] as const) {
    // The far side is the near side in a mirror.
    const m = s ? flip : (v: V3) => v;
    const f = s ? flipM : (v: M3) => v;
    const hand = b.hands[s];
    const arm = reach(m(inChest(m(SHOULDER))), m(hand.at), UPPER, FORE, m(hand.elbow));
    const palm = facing(m(hand.dir), m(hand.back));
    // Half of a turn of the wrist happens in the forearm.
    const half = facing(arm.second[0], mix3(arm.second[1], palm[1], 0.55));
    const at = 4 + s * 7;
    const put = (i: number, r: M3, o: V3, p: V3) => bone(i, f(r), m(o), m(p));
    const from = back(ARM);
    const at1 = m(inChest(m(SHOULDER)));
    put(at, times(arm.first, from), SHOULDER, at1);
    put(at + 1, times(between(arm.first, arm.second, 0.5), from), ELBOW, arm.joint);
    put(at + 2, times(half, from), ELBOW, arm.joint);
    const inHand = (p: V3) => add(arm.end, turn(palm, p));
    const was = (p: V3) => add(WRIST, turn(ARM, p));
    put(at + 3, times(palm, from), WRIST, arm.end);
    const curl = hand.curl;
    const bend = times(palm, about([0, 0, 1], -curl * 1.75));
    const K: V3 = [18, 0, 0];
    const T: V3 = [25.5, -0.3, 0];
    put(at + 4, times(bend, from), was(K), inHand(K));
    put(at + 5, times(times(bend, about([0, 0, 1], -curl * 1.65)), from), was(T), add(inHand(K), turn(bend, sub(T, K))));
    const thumb = hand.thumb ?? curl;
    const X: V3 = [5, -1.5, 7];
    put(at + 6, times(times(palm, times(about([1, 0, 0], thumb * 0.95), about([0, 1, 0], thumb * 0.62))), from), was(X), inHand(X));

    const foot = b.feet[s];
    const j = m(inHips(m(HIP)));
    const leg = reach(j, m(foot.at), THIGH, SHIN, m(foot.knee ?? turn(hipsTurn, [s ? -0.22 : 0.22, 0, 1])));
    const legs = 18 + s * 4;
    const thigh = times(leg.first, back(THIGH_0));
    const shin = times(leg.second, back(SHIN_0));
    put(legs, thigh, HIP, j);
    put(legs + 1, between(thigh, shin, 0.5), KNEE, leg.joint);
    put(legs + 2, shin, KNEE, leg.joint);
    put(legs + 3, f(foot.turn), ANKLE, leg.end);

    const eye = 26 + s * 3;
    const e = m(EYE);
    const [x, y] = b.look;
    bone(eye, times(headTurn, euler(x * 0.5 + (s ? -0.07 : 0.07), y * 0.42, 0)), e, inHead(e));
    // The lid goes where the eye does, a little.
    const lid = -0.44 - b.wide * 0.5 + y * 0.2 + b.blink * (0.94 + b.wide * 0.5 - y * 0.2);
    bone(eye + 1, times(headTurn, about([1, 0, 0], lid)), e, inHead(e));
    const w = m(BROW);
    bone(eye + 2, times(headTurn, about([0, 0, 1], (s ? 1 : -1) * b.brow[1] * 0.35)), w, inHead(add(w, [0, b.brow[0] * 5 - b.blink * 1.5, b.brow[0] * -0.8])));
  }

  if (b.pen) {
    const { at, turn: r, length } = b.pen;
    bone(32, r, [0, 0, 0], at);
    bone(33, r, [0, 0, 0], add(at, turn(r, [224 - length, 0, 0])));
  }
}

/** Something in the hand, from where it is held and which way it goes: the wrist
    that puts it there. `along` is the way his thumb points. */
export function holding(at: V3, along: V3, backOf: V3, elbow: V3, curl = 0.92): Hand {
  const z = unit(along);
  const y = unit(sub(backOf, mul(z, dot(backOf, z))));
  const x = cross(y, z);
  return { at: sub(at, add(mul(x, GRIP[0]), mul(y, GRIP[1]))), dir: x, back: y, elbow, curl, thumb: curl };
}
/** The same in his other hand, whose thumb is on the other side of it. */
export function holding2(at: V3, along: V3, backOf: V3, elbow: V3, curl = 0.92): Hand {
  const h = holding(flip(at), flip(along), flip(backOf), flip(elbow), curl);
  return { ...h, at: flip(h.at), dir: flip(h.dir), back: flip(h.back), elbow };
}
