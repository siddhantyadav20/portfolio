import { ANKLE, HOLD, type Pose } from "./pose";
import {
  about, add, BONES, euler, facing, holding, holding2, mix3, mul, ONE, pose as bones, sub, times, turn, unit,
  type Body, type Foot, type Hand, type M3, type V3,
} from "./rig";
import type { Mouth3 } from "./studio";

/** Things he does because he feels like it. Seconds each. */
export const ACTS = { wave: 2, twirl: 1.5, glasses: 1.5, flip: 0.86, stretch: 2.1 } as const;
export type Act = keyof typeof ACTS;

const rad = Math.PI / 180;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
const step = (t: number, a: number, b: number) => smooth(clamp((t - a) / (b - a)));
const blend = (a: Hand, b: Hand, t: number): Hand => ({
  at: mix3(a.at, b.at, t),
  dir: unit(mix3(a.dir, b.dir, t)),
  back: unit(mix3(a.back, b.back, t)),
  elbow: mix3(a.elbow, b.elbow, t),
  curl: mix(a.curl, b.curl, t),
  thumb: mix(a.thumb ?? a.curl, b.thumb ?? b.curl, t),
});

/** What somebody else would have his hands and feet do, and what they need to know
    to say so: places on his chest and by his hips, as he is stood now. */
export type Ask = (on: {
  /** From where he is stood, to where that is on his chest. */
  chest: (x: number, y: number, z: number) => V3;
  hips: (x: number, y: number, z: number) => V3;
  chestTurn: M3;
  hipsTurn: M3;
  /** An arm hanging, a hand on his hip, and one going from side to side. */
  rest: (side: 1 | -1) => Hand;
  hip: (side: 1 | -1) => Hand;
  wave: (side: 1 | -1) => Hand;
}) => { hands: readonly [Hand, Hand]; feet?: readonly [Foot, Foot] };

/** Goes after a number, and past it a little. */
class Spring {
  v = 0;
  constructor(public at = 0, private readonly k = 150, private readonly c = 17) {}
  to(goal: number, dt: number) {
    for (let left = dt; left > 0; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120);
      this.v += ((goal - this.at) * this.k - this.v * this.c) * h;
      this.at += this.v * h;
    }
    return this.at;
  }
}

const FACES: Record<Pose["mouth"], Mouth3> = {
  smile: { open: 0, smile: 1, wide: 1 },
  work: { open: 0, smile: 0.1, wide: 0.55 },
  oh: { open: 0.5, smile: -0.3, wide: 0.42 },
  scream: { open: 1.1, smile: -0.1, wide: 0.9 },
};

/**
 * Turns a pose into a person.
 *
 * A pose says where his hands and feet are and which way he leans, on a flat
 * page. This gives it depth, weight and timing: a chest that follows his hips, a
 * head that gets there after them, hair that gets there last; and it is where
 * his own ideas come in, laid over whatever the pose has him doing.
 */
export class Performer {
  readonly bones = new Float32Array(BONES * 12);
  private readonly other = new Float32Array(BONES * 12);
  mouth: Mouth3 = { ...FACES.smile };
  act: Act | null = null;
  /** How long he has been at it. */
  since = 0;
  /** 0 on his feet, 1 sat on the line with his legs over it. */
  sat = 0;
  /** 0 to 1: working something out, hand on chin. */
  wonder = 0;
  /** Whether the pen is somewhere. */
  pen = false;
  private time = 0;
  private yaw = new Spring(0, 90, 15);
  private headYaw = new Spring(0, 130, 15);
  private headPitch = new Spring(0, 150, 16);
  private headRoll = new Spring(0, 110, 13);
  private hairX = new Spring(0, 170, 9);
  private hairY = new Spring(0, 200, 10);
  private was: V3 | null = null;
  private kind = "";
  private change = 1;
  private last: readonly [Hand, Hand] | null = null;
  private kept: readonly [Hand, Hand] | null = null;

  do(act: Act) {
    this.act = act;
    this.since = 0;
  }

  /**
   * `at` is where 0, 0 of the pose is, `size` how big he is there, and `spin`
   * how far he has gone over (radians, about his middle). `loose` is a pen that
   * nobody is holding, and stays where it is told whatever he does. `hang` is
   * his hands on an edge at y = 0, and the rest of him under it. `round` is
   * him on a turntable, radians, whatever he is doing up there. `ask` has the last
   * word on his hands and feet, and then there is no pen.
   */
  play(
    p: Pose,
    dt: number,
    o: { at?: V3; size?: number; spin?: number; loose?: { at: V3; angle: number; length: number } | null; hang?: number; round?: number; ask?: Ask } = {},
  ) {
    this.time += dt;
    this.change += dt;
    this.since += dt;
    const { time } = this;
    let act = this.act;
    if (act && this.since > ACTS[act]) act = this.act = null;
    const t = act ? this.since / ACTS[act] : 0;
    /** The act coming on and going off. */
    const on = act ? step(t, 0, 0.16) * (1 - step(t, 0.82, 1)) : 0;
    const { sat, wonder } = this;

    // ---- his middle
    const lean = p.lean * rad;
    const quiet = 1 - clamp(p.flail + p.wide);
    const breath = Math.sin(time * 1.9);
    let face = p.yaw ?? 0;
    if (act === "wave" || act === "twirl") face *= 1 - on;
    const yaw = this.yaw.to(face, dt);
    let down = p.hip[1] + breath * 0.5;
    let fold = clamp(down * 0.009, -0.05, 0.42) * (1 - sat);
    if (act === "flip") fold += Math.sin(clamp(t * 1.1) * Math.PI) * 0.7;
    const sway = Math.sin(time * 0.95) * 0.035 * quiet;
    if (act === "stretch") down -= on * 2;
    down = mix(down, p.hip[1] + 70, sat);
    const hips: V3 = [p.hip[0], 84 - down, 0];
    const wiggle = act === "wave" ? Math.sin(this.since * 13) * 0.05 * on : 0;
    const hipsTurn = euler(yaw * 0.82, fold * 0.45 - sat * 0.08, -lean * 0.7 + sway + wiggle);
    const chestTurn = euler(
      yaw * 1.02 + p.look[0] * 0.14 * quiet,
      fold + breath * 0.012 - (act === "stretch" ? on * 0.16 : 0) + sat * 0.1,
      -lean - sway * 0.8 - wiggle * 1.4,
    );
    const mid = (x: number, y: number, z: number) => add(hips, turn(chestTurn, [x, y - 84, z]));

    // ---- his head, which is late
    const look: [number, number] = [p.look[0], p.look[1]];
    if (act === "wave" || act === "twirl") {
      look[0] *= 1 - on;
      look[1] *= 1 - on;
    }
    if (act === "stretch") look[1] = mix(look[1], -0.7, on);
    look[0] = mix(look[0], 0.35, wonder);
    look[1] = mix(look[1], -0.9, wonder);
    const headTurn = euler(
      this.headYaw.to(yaw * 0.55 + look[0] * 0.72 + (p.turn - p.look[0]) * 0.2, dt),
      this.headPitch.to(look[1] * 0.36 + fold * 0.3 + Math.sin(time * 1.9 - 0.7) * 0.012 + (act === "glasses" ? Math.sin(clamp(t * 1.2) * Math.PI) * 0.12 : 0), dt),
      this.headRoll.to(-(p.head + p.lean * 0.4) * rad - look[0] * 0.07 - wonder * 0.13 + (act === "wave" ? Math.sin(this.since * 6.5) * 0.07 * on : 0) + sway * 0.8, dt),
    );

    // ---- his hands
    const s: readonly [V3, V3] = [mid(25, 143, 0), mid(-25, 143, 0)];
    const kind = p.pole ? "pole" : p.flail >= 0.05 ? "flail" : p.hands ? "hands" : "pen";
    if (kind !== this.kind) {
      this.kept = this.kind ? this.last : null;
      this.kind = kind;
      this.change = 0;
    }
    /** An arm hanging, from the shoulder down. */
    const rest = (side: 1 | -1): Hand => ({
      at: mid(side * (41 + breath * 0.4), 72, 7),
      dir: turn(chestTurn, [side * 0.1, -1, 0.14]),
      back: turn(chestTurn, [side, 0.1, 0.12]),
      elbow: turn(chestTurn, [side, 0, -0.9]),
      curl: 0.36,
    });
    let pen: Body["pen"] = null;
    let spare: V3 | null = null;
    let hands: [Hand, Hand] = [rest(1), rest(-1)];

    if (p.pole) {
      const a = -p.pole.angle * rad;
      const forward = mix(30, 26, sat);
      const spin = act === "twirl" ? smooth(clamp((t - 0.14) / 0.68)) * Math.PI * 4 : 0;
      const aloft = act === "twirl" ? step(t, 0, 0.16) * (1 - step(t, 0.8, 1)) : 0;
      const lift = act === "stretch" ? on * 104 : 0;
      let c = add(turn(euler(yaw, 0, 0), [0, 0, forward - lift * 0.18]), [p.pole.at[0], -p.pole.at[1] + lift, 0]);
      // Sat down, it goes across his knees.
      c = mix3(c, [hips[0], hips[1] + 17, 38], sat);
      c = mix3(c, mid(60, 142, 40), aloft);
      const way = turn(euler(yaw * 0.6 * (1 - aloft), 0, a * (1 - aloft) * (1 - sat) + spin), [1, 0, 0]);
      const grip = (n: number) => add(c, mul(way, n));
      const down1 = 0.5 - lift / 60;
      hands = [
        holding(grip(HOLD), mul(way, -1), [0, down1, 1], [1, -0.25, -0.7]),
        holding2(grip(-HOLD), way, [0, down1, 1], [-1, -0.25, -0.7]),
      ];
      pen = { at: grip(112), turn: facing(way, turn(euler(0, 0, spin), [0, 1, 0])), length: 224 };
      if (aloft) {
        // One hand in the middle of it, and the other out of the way.
        const palm: Hand = { ...holding(c, [0, 1, 0.1], [0.4, 0.2, -1], [0.5, -1, -0.3]), curl: 0.7 };
        hands = [blend(hands[0], palm, aloft), blend(hands[1], this.hip(mid, chestTurn, -1), aloft)];
      }
      const free = act === "wave" || act === "glasses" ? on : 0;
      if (free) hands[1] = blend(hands[1], act === "wave" ? this.wave(s[1], -1) : this.nudge(headTurn, mid, t), free);
      if (wonder) hands[0] = blend(hands[0], this.chin(headTurn, mid, chestTurn), wonder);
    } else if (kind === "hands") {
      const [a, b] = p.hands!;
      const flat = (at: readonly [number, number], side: 1 | -1, from: V3): Hand => {
        const to: V3 = [at[0], -at[1], 10 + Math.sin(time * 5 + side) * 7];
        const dir = unit(sub(to, from));
        return { at: to, dir: unit(add(dir, [side * 0.2, 0.25, 0.1])), back: unit([-dir[1] * side * 0.8, 1, -0.2]), elbow: [side * 0.2, -1, -0.7], curl: 0.08, thumb: 0 };
      };
      hands = [flat(a, 1, s[0]), flat(b, -1, s[1])];
    } else {
      // The pen, from its point back through his hand.
      const f = p.flail;
      const tip: V3 = [p.tip[0], -p.tip[1], 0];
      // Up by his chest to draw, and lower to carry.
      const low = clamp((86 - tip[1]) / 40);
      const toward = sub(add(s[0], turn(chestTurn, [mix(6, 14, low), mix(-16, -66, low), 32])), tip);
      const far = Math.hypot(...toward);
      let g = add(tip, mul(unit(toward), Math.min(86, Math.max(52, far * 0.8))));
      const off = sub(g, s[0]);
      const most = 86;
      const gone = Math.hypot(...off);
      if (gone > most) g = add(s[0], mul(off, most / gone));
      const way = unit(sub(tip, g));
      const draw = holding(g, way, turn(chestTurn, [0.35, 0.75, 0.6]), turn(chestTurn, [0.55, -1, -0.35]));
      const raised = blend(rest(-1), this.wave(s[1], -1, p.wave * rad), smooth(clamp(p.raise)));
      hands = [draw, raised];
      pen = { at: tip, turn: facing(way, [0, 1, 0.2]), length: 168 };
      if (f >= 0.05) {
        const w = p.time * 21;
        const wild = (side: 1 | -1, k: number): Hand => {
          const a = Math.sin(w + k);
          const b = Math.cos(w * 0.93 + k);
          const at = add(s[side > 0 ? 0 : 1], [side * (56 + b * 7), 34 + a * 24, 14 + b * 22]);
          return { at, dir: unit([side * 0.6, 0.9 + a * 0.4, 0.2 * b]), back: [side * 0.2, 0.3, -1], elbow: [side, -0.7, -0.4], curl: 0.04, thumb: 0 };
        };
        hands = [blend(draw, wild(1, 0), f), blend(raised, wild(-1, 2.2), f)];
        pen = null;
      }
    }
    if (kind === "pole" && act === "flip") {
      // Held in tight, all the way round.
      const k = Math.sin(clamp(t) * Math.PI) * 8;
      hands = hands.map((h) => ({ ...h, at: add(h.at, [0, 0, k * 0.4]) })) as [Hand, Hand];
    }
    if (this.kept && this.change < 0.2) {
      const w = smooth(this.change / 0.2);
      hands = [blend(this.kept[0], hands[0], w), blend(this.kept[1], hands[1], w)];
    }
    this.last = hands;
    if (o.loose) {
      const { at, angle, length } = o.loose;
      pen = { at: [0, 0, 0], turn: times(about([0, 0, 1], -angle * rad), about([1, 0, 0], time * 5)), length };
      spare = at;
    }
    this.pen = !!pen;

    // ---- his feet
    const f = p.flail;
    const feet = ([1, -1] as const).map((side, n): Foot => {
      if (p.feet) {
        const [x, y] = p.feet[n];
        const across = Math.sin(yaw) * -side * 5;
        let at: V3 = [x, -y, across];
        let r = euler(yaw * 0.92, 0, -(p.tilt?.[n] ?? 0) * rad);
        if (act === "flip") {
          const tuck = Math.sin(clamp(t * 1.04) * Math.PI);
          at = mix3(at, add(hips, turn(hipsTurn, [side * 13, -34, 22])), tuck);
          r = times(r, euler(0, 0.5 * tuck, 0));
        }
        if (sat) {
          const swing = Math.sin(time * 2.6 + (side > 0 ? 0 : 2.4));
          at = mix3(at, add(hips, [side * 12, -62 + Math.abs(swing) * 3, 24 + swing * 15]), sat);
          r = times(r, euler(0, sat * (0.25 - swing * 0.3), 0));
        }
        return { at, turn: r, knee: sat ? turn(hipsTurn, [side * 0.22, 0.6 * sat, 1]) : undefined };
      }
      const k = Math.sin(p.time * 24 + (side > 0 ? 0 : Math.PI));
      const k2 = Math.cos(p.time * 24 + (side > 0 ? 0 : Math.PI));
      const stand = turn(euler(yaw, 0, 0), [side * 14, 0, 0]);
      const out = side > 0 ? p.step * 34 : p.step * 12;
      const lift = side > 0 ? Math.sin(clamp(p.step) * Math.PI) * 5 : 0;
      const floor: V3 = [stand[0] + out, ANKLE + lift, stand[2]];
      // Running, on nothing.
      const run = add([hips[0], 0, 0], turn(euler(yaw, 0, 0), [side * 12, 30 + k2 * 15, k * 36]));
      return { at: mix3(floor, run, f), turn: times(euler(yaw * 0.85, 0, 0), euler(0, f * (0.35 - k * 0.7), 0)) };
    }) as [Foot, Foot];

    // ---- or whatever he is asked to
    if (o.ask) {
      const wanted = o.ask({
        chest: mid,
        hips: (x, y, z) => add(hips, turn(hipsTurn, [x, y - 84, z])),
        chestTurn, hipsTurn, rest,
        hip: (side) => this.hip(mid, chestTurn, side),
        wave: (side) => this.wave(s[side > 0 ? 0 : 1], side),
      });
      hands = [...wanted.hands];
      if (wanted.feet) feet.splice(0, 2, ...wanted.feet);
      pen = null;
      this.pen = false;
    }

    // ---- by his fingertips
    if (o.hang) {
      const up = (side: 1 | -1): Hand => ({ at: sub([side * 38, -13, -8], o.at ?? [0, 0, 0]), dir: [0, 0.75, 0.66], back: [0, 0.66, -0.75], elbow: [side, -0.4, -0.6], curl: 0.75, thumb: 0.1 });
      hands = [blend(hands[0], up(1), o.hang), blend(hands[1], up(-1), o.hang)];
      if (!o.loose) pen = null;
      this.pen = !!pen;
    }

    // ---- his hair, which is later still
    const top = add(add(hips, o.at ?? [0, 0, 0]), turn(headTurn, [0, 150, 0]));
    const v = this.was && dt > 0 ? mul(sub(top, this.was), 1 / dt) : [0, 0, 0];
    this.was = top;
    const hair = [
      clamp(this.hairX.to(clamp(v[0] * 0.0016, -0.4, 0.4), dt), -0.5, 0.5),
      clamp(this.hairY.to(clamp(v[1] * 0.0007, -0.5, 0.35), dt), -0.6, 0.45),
    ] as const;

    // ---- his face
    const goal = act === "wave" ? { open: 0.75, smile: 1, wide: 1.05 } : act === "twirl" || act === "flip" ? { open: 0.45, smile: 1, wide: 1.05 } : act === "stretch" ? { open: 0.75 * on, smile: 0.1, wide: 0.6 } : wonder > 0.5 ? { open: 0, smile: 0.15, wide: 0.5 } : FACES[p.mouth];
    const near = Math.min(1, dt / 0.055);
    this.mouth = { open: mix(this.mouth.open, goal.open, near), smile: mix(this.mouth.smile, goal.smile, near), wide: mix(this.mouth.wide, goal.wide, near) };
    const worried = p.mouth === "oh" || p.mouth === "scream" ? 1 : 0;
    const blink = Math.max(p.blink, act === "stretch" ? on : 0, act === "wave" ? 0.25 * on : 0);

    const body: Body = {
      hips, hipsTurn, chestTurn, headTurn, hair, hands, feet, look, blink, wide: p.wide,
      brow: [p.wide + (p.mouth === "work" ? -0.45 : 0) + wonder * 0.7 + (act === "wave" ? 0.6 * on : 0), worried * p.wide - (p.mouth === "work" ? 0.35 : 0)],
      pen,
    };
    const size = o.size ?? 1;
    const at = o.at ?? [0, 0, 0];
    const over = o.spin ?? 0;
    const flip = act === "flip" ? -smooth(clamp((t - 0.06) / 0.86)) * Math.PI * 2 : 0;
    let place: { turn: M3; at: V3 } | undefined;
    if (size !== 1 || over || flip || o.at || o.round) {
      const own = over || flip ? times(about([0, 0, 1], -over), about([1, 0, 0], flip)) : ONE;
      const r = o.round ? times(about([0, 1, 0], o.round), own) : own;
      const pivot: V3 = [hips[0], hips[1] + (flip ? 22 : 30), 0];
      const m = r.map((c) => mul(c, size)) as unknown as M3;
      place = { turn: m, at: add(at, sub(mul(pivot, size), turn(m, pivot))) };
    }
    bones(body, this.bones, place);
    if (spare) {
      // It is not going round with him.
      bones(body, this.other, { turn: ONE.map((c) => mul(c, size)) as unknown as M3, at: spare });
      this.bones.set(this.other.subarray(32 * 12), 32 * 12);
    }
  }

  /** Up beside his head, going from side to side. */
  private wave(from: V3, side: 1 | -1, angle = Math.sin(this.since * 13) * 0.42): Hand {
    return {
      at: add(from, [side * (40 + Math.sin(angle) * side * 13), 42, 16]),
      dir: unit([side * 0.18 + Math.sin(angle), 1, 0.12]),
      back: [0, 0, -1],
      elbow: [side, -0.9, -0.2],
      curl: 0.04,
      thumb: 0,
    };
  }
  private hip(mid: (x: number, y: number, z: number) => V3, r: M3, side: 1 | -1): Hand {
    return { at: mid(side * 38, 94, 4), dir: turn(r, [-side * 0.75, -0.5, 0.35]), back: turn(r, [side * 0.5, -0.3, 0.8]), elbow: turn(r, [side, 0.1, -0.5]), curl: 0.6 };
  }
  /** A finger to the side of his glasses, and up. */
  private nudge(head: M3, mid: (x: number, y: number, z: number) => V3, t: number): Hand {
    const neck = mid(0, 160, -2);
    const push = step(t, 0.3, 0.42) * 2.5;
    const nose = add(neck, turn(head, [-33, 45 + push, 40]));
    const dir = turn(head, unit([0.5, 0.86, 0.02]));
    return { at: sub(nose, mul(dir, 33)), dir, back: turn(head, [-0.8, 0.3, 0.6]), elbow: [-1, -0.9, 0.1], curl: 0.16, thumb: 0.4 };
  }
  private chin(head: M3, mid: (x: number, y: number, z: number) => V3, r: M3): Hand {
    const neck = mid(0, 160, -2);
    const at = add(neck, turn(head, [13, -5 + Math.sin(this.time * 5) * 1.2, 34]));
    const dir = turn(r, unit([-0.45, 0.85, -0.1]));
    return { at: sub(at, mul(dir, 17)), dir, back: turn(r, [0.3, 0.1, 1]), elbow: [0.6, -1, 0.1], curl: 0.6, thumb: 0.1 };
  }
}
