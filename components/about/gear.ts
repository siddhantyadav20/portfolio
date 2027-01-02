import type { Ask } from "@/components/draft/DraftHome/perform";
import { REST, type Pose } from "@/components/draft/DraftHome/pose";
import {
  add, BONES, euler, holding, mul, sub, times, turn, unit, type Foot, type Hand, type M3, type V3,
} from "@/components/draft/DraftHome/rig";

/* What he has with him in each chapter, where it goes on him, and how he stands
   with it. The shapes are scripts/figure/gear.mjs, and a thing's place in GEAR is
   its bone in that file. */

export const FILE = "/media/about/gear.bin";

export const GEAR = [
  "pack", "books", "laptop", "phone", "say1", "say2", "say3", "vestHips", "vestChest", "hat", "plan", "bricks",
  "torch", "tablet", "roof", "beam", "spot",
] as const;
export type Gear = (typeof GEAR)[number];

/** Somewhere, and which way up. */
type Place = { turn: M3; at: V3 };
const IN_PLACE: Place = { turn: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], at: [0, 0, 0] };
const on = (a: Place, b: Place): Place => ({ turn: times(a.turn, b.turn), at: add(a.at, turn(a.turn, b.at)) });
/** Grown out of a point, which is where it is when there is none of it. */
const grown = (k: number, from: V3): Place => ({ turn: IN_PLACE.turn.map((c) => mul(c, k)) as unknown as M3, at: sub(from, mul(from, k)) });

export const STAGES = ["university", "likeminds", "mistry", "win"] as const;
export type StageName = (typeof STAGES)[number];

/** How long after he has turned round each thing is there, seconds. */
const WORN: Record<StageName, Partial<Record<Gear, number>>> = {
  university: { pack: 0, books: 0, laptop: 0.06 },
  likeminds: { phone: 0, say1: 0.3, say2: 0.62, say3: 0.94 },
  mistry: { hat: 0.05, vestHips: 0, vestChest: 0, plan: 0, bricks: 0.1 },
  win: { torch: 0, tablet: 0, roof: 0.05, beam: 0.5, spot: 0.62 },
};
export const wears = (stage: StageName, gear: Gear) => WORN[stage][gear];

/** How far up he sits. */
const SEAT = 50;
/** The end of the house, at the back: the middle of its eaves. */
const ROOF: V3 = [22, 308, -58];
/** The point on it he is looking at. */
const AIM: V3 = [52, 331, -58];

const WRIST: V3 = [25 + 78 * Math.cos(0.7), 143 - 78 * Math.sin(0.7), 0];
const ALONG: V3 = [Math.cos(0.7), -Math.sin(0.7), 0];
/** What is in his fist, in the hand's terms: along his fingers, off the back of it,
    and out past his thumb. */
const palm = (side: 1 | -1): Place => {
  const x: V3 = [ALONG[0] * side, ALONG[1], 0];
  const y: V3 = [-ALONG[1] * side, ALONG[0], 0];
  // His right is a mirror, so there it is out past his little finger.
  const t: M3 = [x, y, [0, 0, side]];
  return { turn: t, at: add([WRIST[0] * side, WRIST[1], 0], add(mul(x, 19.5), mul(y, -7.5))) };
};
/** Held like a stick: its length where his thumb points. */
const STICK: M3 = [[0, 0, 1], [0, 1, 0], [-1, 0, 0]];
/** Lying in his hand, and facing him. */
const FACE_UP: M3 = [[-1, 0, 0], [0, -1, 0], [0, 0, 1]];

/** How he is, in each of them. */
export type Manner = Pick<Pose, "look" | "mouth" | "hip" | "yaw"> & { sat?: true; up: number };
export const MANNER: Record<StageName, Manner> = {
  university: { look: [0.05, 0.75], mouth: "work", hip: [0, 0], yaw: -0.42, sat: true, up: SEAT },
  likeminds: { look: [0.3, 0.42], mouth: "smile", hip: [0, 0], yaw: -0.2, up: 0 },
  mistry: { look: [-0.25, -0.05], mouth: "smile", hip: [-3, 1], yaw: -0.3, up: 0 },
  win: { look: [0.42, -0.78], mouth: "smile", hip: [-2, 0], yaw: 0.24, up: 0 },
};
export const STOOD: Pose = { ...REST, feet: [[14, -12], [-14, -12]], tilt: [0, 0] };

/** What his hands and feet do about it. `time` is for what is never quite still. */
export const asked = (stage: StageName, time: number): Ask => (him) => {
  const { chest, hips, chestTurn: c, hipsTurn: h, rest } = him;
  if (stage === "university") {
    const key = (side: 1 | -1): Hand => ({
      at: hips(side * 11, 114 + Math.max(0, Math.sin(time * 9 + side * 1.3)) * 1.6, 17),
      dir: turn(h, unit([-side * 0.12, -0.12, 1])),
      back: turn(h, [0, 1, 0.2]),
      elbow: turn(h, [side, -0.5, -0.4]),
      curl: 0.14,
      thumb: 0.2,
    });
    const foot = (side: 1 | -1): Foot => {
      const swing = Math.sin(time * 1.7 + side) * (side > 0 ? 5 : 1.5);
      return {
        at: add([0, 12 - SEAT + Math.max(0, swing) * 0.4, 0], turn(euler(-0.42, 0, 0), [side * 14, 0, 38 + swing])),
        turn: euler(-0.42 + side * 0.06, -Math.max(0, swing) * 0.05, 0),
        knee: turn(h, [side * 0.25, 0.9, 1]),
      };
    };
    return { hands: [key(1), key(-1)], feet: [foot(1), foot(-1)] };
  }
  if (stage === "likeminds") {
    return {
      hands: [
        holding(chest(20, 122, 41), turn(c, unit([0.12, 1, 0.34])), turn(c, [0.35, -0.3, 1]), turn(c, [0.7, -1, -0.2]), 0.62),
        rest(-1),
      ],
    };
  }
  if (stage === "mistry") {
    return { hands: [holding(chest(36, 98, 27), turn(c, unit([0.2, 1, -0.3])), turn(c, [0.5, 0, 1]), turn(c, [1, -0.6, -0.5]), 0.8), him.hip(-1)] };
  }
  const from: V3 = chest(52, 150, 34);
  const way = unit(sub(add(AIM, [Math.sin(time * 0.8) * 9, Math.sin(time * 1.3) * 3, 0]), from));
  return { hands: [holding(from, way, [0.75, -0.25, 0.9], [1, -0.9, 0.1], 0.9), { ...rest(-1), curl: 0.62 }] };
};

const read = (bones: Float32Array, i: number): Place => {
  const b = bones.subarray(i * 12, i * 12 + 12);
  return { turn: [[b[0], b[4], b[8]], [b[1], b[5], b[9]], [b[2], b[6], b[10]]], at: [b[3], b[7], b[11]] };
};

const SAID: Record<"say1" | "say2" | "say3", { at: V3; from: V3 }> = {
  say1: { at: [-82, 236, 24], from: [-30, 200, 20] },
  say2: { at: [92, 282, 6], from: [40, 220, 10] },
  say3: { at: [-70, 300, -12], from: [-26, 250, 0] },
};

/** Everything he has on him, put where it goes. `much` is how much of each there is. */
export function dress(out: Float32Array, bones: Float32Array, much: (gear: Gear) => number, o: { round: number; time: number }) {
  const ground: Place = { turn: euler(o.round, 0, 0), at: [0, 0, 0] };
  const chest = read(bones, 1);
  const held = on(read(bones, 7), palm(1));
  const other = on(read(bones, 14), palm(-1));
  const torch = on(held, { turn: STICK, at: [0, 0, 0] });
  const put = (gear: Gear, p: Place) => {
    const n = GEAR.indexOf(gear) * 12;
    for (let k = 0; k < 3; k++) {
      for (let j = 0; j < 3; j++) out[n + k * 4 + j] = p.turn[j][k];
      out[n + k * 4 + 3] = p.at[k];
    }
  };
  out.fill(0);
  GEAR.forEach((gear) => {
    const k = much(gear);
    if (k <= 0.002) return;
    switch (gear) {
      case "pack":
        return put(gear, on(chest, grown(k, [0, 122, -20])));
      case "books":
        return put(gear, on(ground, on({ turn: euler(-0.42, 0, 0), at: [0, 0, 0] }, grown(k, [0, 0, -6]))));
      case "laptop":
        return put(gear, on(read(bones, 0), on({ turn: IN_PLACE.turn, at: [0, 103, 34] }, grown(k, [0, 0, 0]))));
      case "phone":
        return put(gear, on(held, on({ turn: FACE_UP, at: [-3, -1.5, 9] }, grown(k, [0, 0, 0]))));
      case "say1":
      case "say2":
      case "say3": {
        const { at, from } = SAID[gear];
        const i = Number(gear[3]);
        const bob: V3 = [Math.sin(o.time * 0.7 + i * 2) * 3, Math.sin(o.time * 1.1 + i * 1.7) * 4.5, 0];
        const t = Math.min(1, k);
        return put(gear, on(ground, {
          turn: euler(at[0] * -0.0028 + Math.sin(o.time * 0.6 + i) * 0.07, 0.05, Math.sin(o.time * 0.9 + i * 2.2) * 0.035).map((c) => mul(c, k)) as unknown as M3,
          at: add(add(from, mul(sub(at, from), t)), mul(bob, t)),
        }));
      }
      // Under his shirt until it is wanted, and then over it.
      case "vestHips":
        return put(gear, on(read(bones, 0), grown(0.86 + 0.14 * k, [0, 112, 0])));
      case "vestChest":
        return put(gear, on(chest, grown(0.86 + 0.14 * k, [0, 112, 0])));
      case "hat":
        return put(gear, on(read(bones, 2), on({ turn: euler(0, -0.07, 0.05), at: [0, 20.5 + (1 - Math.min(1, k)) * 60, -2] }, grown(1.1 * Math.min(1, k * 1.6), [0, 240, -3]))));
      case "plan":
        return put(gear, on(held, on({ turn: STICK, at: [0, 0, 16] }, grown(k, [0, 0, 0]))));
      case "bricks":
        return put(gear, on(ground, on({ turn: euler(0.3, 0, 0), at: [-92, 0, 14] }, grown(k, [0, 0, 0]))));
      case "torch":
        return put(gear, on(torch, grown(k, [0, 0, 0])));
      case "beam":
        return put(gear, on(torch, { turn: [[k, 0, 0], [0, 0.3 + 0.7 * k, 0], [0, 0, 0.3 + 0.7 * k]], at: [0, 0, 0] }));
      case "tablet":
        return put(gear, on(other, on({ turn: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], at: [2, 1, -6] }, grown(k, [0, 0, 0]))));
      case "roof":
        return put(gear, { turn: grown(Math.min(1, k * 1.2), [0, 0, 0]).turn, at: add(ROOF, [0, (1 - k) * 90, 0]) });
      case "spot": {
        // Where the light would land, which is as far as the house.
        const way = torch.turn[0];
        const t = (ROOF[2] + 1.6 - torch.at[2]) / (way[2] || -1e-3);
        const at = add(torch.at, mul(way, t));
        // And only while there is house there for it to land on.
        const edge = Math.min(at[1] - ROOF[1], 62 - Math.abs(at[0] - ROOF[0]) * 0.5 - (at[1] - ROOF[1]));
        const lit = way[2] < 0 ? 0.8 * k * Math.min(1, Math.max(0, edge / 12)) : 0;
        return put(gear, { turn: [[lit, 0, 0], [0, lit, 0], [0, 0, lit && 1]], at });
      }
    }
  });
  return out;
}
export const gearBones = () => new Float32Array(BONES * 12);

/** His hair goes down for a hat, and in. Bone 3 is the top of it, and turns about there. */
export function flatten(bones: Float32Array, much: number) {
  const m = Math.min(1, Math.max(0, much));
  const down = 1 - 0.58 * m;
  const inward = 1 - 0.24 * m;
  const p = on(read(bones, 3), {
    turn: [[inward, 0, 0], [0, down, 0], [0, 0, inward]],
    at: [0, 236 * (1 - down), -3 * (1 - inward)],
  });
  for (let a = 0; a < 3; a++) {
    for (let j = 0; j < 3; j++) bones[36 + a * 4 + j] = p.turn[j][a];
    bones[36 + a * 4 + 3] = p.at[a];
  }
}
