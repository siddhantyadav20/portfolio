import { ANKLE, REST, type Pose } from "./pose";

/**
 * A line with some spring in it, and somebody standing on it who would rather
 * not be. No DOM in here: lengths are design pixels, y goes down, 0 is the line
 * when nothing is touching it.
 *
 * Nothing he does is a recording. The line is a string of points pulling on
 * their neighbours; he is a weight on two springy legs and a stick balanced on
 * its end, who can see which way he is going about a tenth of a second late.
 * That lateness is what makes him look like a person.
 */
type P = readonly [number, number];
const NODES = 65;
const DT = 1 / 480;
/** How fast a wave crosses, in lengths of the line a second. */
const WAVE = 2.6;
const G = 1500;
/** His legs: stiffness and damping, per unit of him. */
const LEG = 260;
const LEG_DAMP = 17;
/** How far over is too far. */
const LOST = 0.92;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
const deg = 180 / Math.PI;

export type Phase = "gone" | "falling" | "on" | "lost";

export class Tightrope {
  readonly y = new Float64Array(NODES);
  readonly v = new Float64Array(NODES);
  phase: Phase = "gone";
  /** Seconds in this phase. */
  since = 0;
  time = 0;
  /** Where the soles of his feet would be if his legs were straight. */
  body = 0;
  bodyV = 0;
  /** Over to the right is positive, radians. */
  tip = 0;
  tipV = 0;
  /** How rattled he is, 0 to 1. */
  worry = 0;
  /** The pen, on its way down to him and then in his hands. */
  pen: { state: "none" | "coming" | "held" | "dropped"; x: number; y: number; angle: number; t: number } = {
    state: "none", x: 0, y: 0, angle: 0, t: 0,
  };
  /** Where somebody has hold of the line. */
  grab: { x: number; y: number } | null = null;
  /** 0 to 1: how much of his mind is on staying up. Nobody does a flip and
      frets about it. */
  steady = 0;
  /** How fast he is walking along it, and which way he is turned. */
  vx = 0;
  heading = 0;
  private to: number | null = null;
  private stride = 0;
  /** On his way up from a jump he meant to do. */
  private leapt = false;
  /** What he is looking at, if anything: from his face, roughly -1 to 1. */
  watch: P | null = null;

  /** How far above the line he starts, and how far below he is out of sight. */
  private from = 900;
  private gone = 500;
  private felt = 0;
  private feltV = 0;
  private slope = 0;
  private drift = 0;
  private wheel = 0;
  private gust = 7;
  private look: [number, number] = [0, 0];
  private hands: [[number, number], [number, number]] = [[74, -186], [-74, -186]];
  private poleY = -104;
  private poleA = 0;
  private kick = 0;
  private blinkAt = 2;
  private readonly dx: number;
  private readonly mass: number;

  constructor(
    /** The line's length, where he stands on it, his size, and how far he sinks it. */
    readonly length: number,
    public x: number,
    readonly size: number,
    sag: number,
  ) {
    this.dx = length / (NODES - 1);
    this.mass = (sag * 4 * WAVE * WAVE * length) / G;
  }

  /** The line's height at `x`. */
  at(x: number) {
    const i = clamp(x / this.dx, 0, NODES - 1.001);
    const n = Math.floor(i);
    return mix(this.y[n], this.y[n + 1], i - n);
  }

  /** Spreads a push over a few points, so that it is a finger and not a pin. */
  private push(x: number, dv: number, wide: number) {
    let sum = 0;
    const w: number[] = [];
    for (let i = 1; i < NODES - 1; i++) {
      const d = (i * this.dx - x) / wide;
      w[i] = Math.exp(-d * d);
      sum += w[i];
    }
    for (let i = 1; i < NODES - 1; i++) this.v[i] += (dv * w[i]) / sum;
  }

  /** A flick, in units a second at the place that was flicked. */
  pluck(x: number, speed: number) {
    const wide = this.length * 0.055;
    this.push(x, (speed * 2.4 * wide * 1.77) / this.dx, wide);
  }

  /** The page moved, and the line with it. */
  shake(by: number) {
    for (let i = 1; i < NODES - 1; i++) this.v[i] += by * Math.sin((Math.PI * i) / (NODES - 1));
    if (this.phase === "on") this.tipV += by * 0.0007 * (Math.sin(this.time * 3) > 0 ? 1 : -1);
  }

  /** Somebody pokes him, from one side or the other. */
  poke(side: 1 | -1) {
    if (this.phase === "on") this.tipV += side * 2.3;
  }

  /** Along the line to there. */
  walk(to: number | null) {
    this.to = to;
  }
  get walking() {
    return this.to !== null;
  }

  /** Off the line, straight up. */
  hop(speed: number) {
    if (this.phase !== "on") return;
    this.body = Math.min(this.body, this.at(this.x));
    this.bodyV = -speed;
    this.leapt = true;
  }

  drop(from = 900, gone = 500) {
    if (this.phase !== "gone") return;
    this.from = from;
    this.gone = gone;
    this.go("falling");
    this.body = -this.from;
    this.bodyV = 500;
    this.vx = 0;
    this.to = null;
    this.tip = 0.06;
    this.tipV = 0;
    this.pen.state = "none";
  }

  /** Already up there, and managing. For anybody who asked for less motion. */
  settle() {
    this.drop();
    for (let i = 0; i < 480 * 14; i++) this.tick(DT, true);
    this.time = 0;
  }

  private go(phase: Phase) {
    this.phase = phase;
    this.since = 0;
  }

  step(seconds: number) {
    for (let left = Math.min(seconds, 0.05) + this.drift; ; left -= DT) {
      if (left < DT) {
        this.drift = left;
        break;
      }
      this.tick(DT);
    }
  }

  private tick(dt: number, calm = false) {
    this.time += dt;
    this.since += dt;
    const { y, v, dx } = this;

    // ---- the line
    const c2 = (WAVE * this.length) ** 2 / (dx * dx);
    for (let i = 1; i < NODES - 1; i++) {
      const lap = y[i - 1] + y[i + 1] - 2 * y[i];
      const lapV = v[i - 1] + v[i + 1] - 2 * v[i];
      v[i] += (c2 * lap + 22 * lapV - (this.phase === "on" ? 3.4 : 1.5) * v[i]) * dt;
    }
    if (this.grab) {
      const n = clamp(Math.round(this.grab.x / dx), 1, NODES - 2);
      const to = this.grab.y;
      for (const [i, k] of [[n - 1, 0.6], [n, 1], [n + 1, 0.6]] as const) {
        if (i > 0 && i < NODES - 1) v[i] += ((to - y[i]) * 5200 - v[i] * 90) * k * dt;
      }
    }

    // ---- his weight on it
    const stance = 14 * this.size;
    const ground = this.at(this.x);
    const wide = Math.max(stance, dx);
    if (this.phase === "falling" || this.phase === "on") {
      const i = clamp(this.x / dx, 1, NODES - 2);
      const groundV = v[Math.round(i)];
      const bend = this.body - ground;
      // There is only so fast a person falls.
      this.bodyV = Math.min(this.bodyV + G * dt, 1050);
      if (bend > 0) {
        if (this.phase === "falling") {
          this.go("on");
          this.tipV = calm ? 0.2 : 1.5;
          this.worry = 1;
        }
        // Legs push and never pull, and there is an end to how far they fold.
        const most = 40 * this.size;
        const stiff = LEG * bend + (bend > most ? (bend - most) * 1500 : 0);
        const force = Math.max(0, stiff + LEG_DAMP * (this.bodyV - groundV));
        this.bodyV -= force * dt;
        this.push(this.x, (force * dt * this.mass) / dx, wide);
        // Thrown, but never as high as the words above him.
        if (!this.leapt) this.bodyV = Math.max(this.bodyV, -330);
      }
      this.body += this.bodyV * dt;
      if (this.bodyV > 0) this.leapt = false;
    }
    for (let i = 1; i < NODES - 1; i++) y[i] = clamp(y[i] + v[i] * dt, -260, 260);

    // ---- staying up
    if (this.phase === "on") {
      // A long line tilts less for the same wave, and should be as hard to stand on.
      const s = ((this.at(this.x + wide) - this.at(this.x - wide)) / (2 * wide)) * (this.length / 430);
      const ds = (s - this.slope) / dt;
      this.slope = s;
      const lag = Math.min(1, dt / 0.105);
      this.felt += (this.tip - this.felt) * lag;
      this.feltV += (this.tipV - this.feltV) * lag;
      const pole = this.pen.state === "held";
      const most = pole ? 15 : 10.5;
      const fight = clamp(this.felt * 38 + this.feltV * (pole ? 6.9 : 6.3), -most, most);
      // Nobody falls off twice in a row: until he has found his feet he is lucky.
      const over = Math.max(0, Math.abs(this.tip) - 0.42) * Math.sign(this.tip);
      const save = this.since < 4.5 ? over * 95 + (over ? this.tipV * 3 : 0) : 0;
      const sway = calm ? 0 : 0.5 * Math.sin(this.time * 1.7) + 0.4 * Math.sin(this.time * 2.9 + 1);
      // And a drop is a jolt, whichever way he happened to be going.
      const jolt = this.bodyV * 0.022 * Math.sin(this.time * 2.3);
      this.tipV -= (this.tip * 70 + this.tipV * 12) * this.steady * dt;
      this.tipV += (9 * Math.sin(this.tip) + 14 * s + clamp(ds, -9, 9) * 4.4 + jolt + sway - fight - save) * dt;
      this.tip += this.tipV * dt;
      const trouble = clamp(Math.abs(this.tip) * 2.6 + Math.abs(this.tipV) * 0.42 + (Math.abs(this.bodyV) / 700) * (1 - this.steady) - 0.12);
      this.worry += (trouble - this.worry) * Math.min(1, dt / (trouble > this.worry ? 0.06 : 0.7));
      this.wheel += dt * (4 + 12 * this.worry);
      if (!calm && this.time > this.gust) {
        this.gust = this.time + 6 + 4 * Math.abs(Math.sin(this.time * 7));
        if (this.worry < 0.2) this.pluck(this.length * (Math.sin(this.time * 5) > 0 ? 0.3 : 0.7), 260);
      }
      if (Math.abs(this.tip) > LOST) {
        this.go("lost");
        this.bodyV = -260;
        if (this.pen.state === "held") Object.assign(this.pen, { state: "dropped", t: 0 });
      }
    } else if (this.phase === "lost") {
      this.bodyV += G * dt;
      this.body += this.bodyV * dt;
      this.tip += Math.sign(this.tip) * 2.4 * dt;
      if (this.body > this.gone) this.go("gone");
    }

    // ---- getting about
    if (this.phase === "on") {
      let go = 0;
      if (this.to !== null) {
        const far = this.to - this.x;
        if (Math.abs(far) < 3) this.to = null;
        else if (this.worry < 0.5) go = clamp(far * 3.2, -96, 96) * this.size;
      }
      this.vx += clamp(go - this.vx, -420 * dt, 420 * dt);
      this.x += this.vx * dt;
      this.stride = (this.stride + (Math.abs(this.vx) * dt) / (84 * this.size)) % 1;
      const face = clamp(this.vx / 40, -1, 1);
      this.heading += (face - this.heading) * Math.min(1, dt / 0.13);
    } else this.heading = 0;

    // ---- the pen
    const { pen } = this;
    pen.t += dt;
    if (this.phase === "on" && pen.state === "none" && this.since > (calm ? 0 : 1.9)) {
      Object.assign(pen, { state: calm ? "held" : "coming", t: 0 });
    }
    if (pen.state === "coming") {
      const left = (0.95 - pen.t) / 0.95;
      const down = 1 - left;
      pen.x = left * 60;
      pen.y = mix(-this.from / this.size, this.body / this.size - 212, down * down);
      pen.angle = left * -420;
      if (pen.t >= 0.95) {
        Object.assign(pen, { state: "held", t: 0 });
        this.poleY = -212;
        this.poleA = 0;
        this.bodyV += 260;
        this.tipV += this.tip >= 0 ? -1.3 : 1.3;
      }
    } else if (pen.state === "dropped") {
      pen.y = this.body / this.size - 104 + pen.t * pen.t * 420;
      pen.x += Math.sign(this.tip || 1) * 90 * dt;
      pen.angle += 260 * dt;
      if (pen.t > 2) pen.state = "none";
    }
  }

  /** He has come off it and is on his way out: how far along, and how far round. */
  get tumble() {
    return this.phase === "lost"
      ? { x: Math.sign(this.tip) * (30 + this.since * 190), turn: Math.sign(this.tip) * this.since * 150 }
      : { x: 0, turn: 0 };
  }

  /** Him, now, standing on y = 0 of a drawing `size` times its own size. */
  pose(dt: number): Pose {
    const near = (ms: number) => Math.min(1, (dt * 1000) / ms);
    const k = this.size;
    const pose: Pose = { ...REST, time: this.time };
    const lean = this.tip * deg;
    const body = this.body / k;

    if (this.phase !== "on") {
      pose.flail = 1;
      pose.wide = 1;
      pose.mouth = "scream";
      pose.lean = this.phase === "lost" ? 0 : lean;
      this.hands = [[74, -186], [-74, -186]];
      this.look = [0, 0.4];
      return pose;
    }

    const w = this.worry;
    pose.lean = lean * 0.92;
    const hip: P = [-this.tip * 24, body];
    pose.hip = hip;

    // A leg goes out on the side he is not falling towards.
    this.kick = mix(this.kick, Math.sign(this.tip) * smooth(clamp((Math.abs(this.tip) - 0.2) / 0.34)), near(70));
    const out = this.kick;
    /** One foot in front of the other, as much as he is walking. */
    const gait = smooth(clamp(Math.abs(this.vx) / (36 * k)));
    pose.yaw = this.heading * 1.12;
    pose.hip = [hip[0], hip[1] + gait * (2.5 - 2.5 * Math.cos(this.stride * Math.PI * 4))];
    const foot = (side: 1 | -1): [P, number] => {
      const up = clamp(-side * out);
      const stand = side * mix(14, 4, Math.abs(out));
      // His feet stay on the line until his legs run out of length.
      const floor = Math.min(this.at(this.x + stand * k) / k, body);
      const at: P = [
        mix(stand, hip[0] + side * 54, up),
        mix(floor - ANKLE, hip[1] - 84 + 46, up),
      ];
      const tilt = Math.atan2(this.at(this.x + stand * k + 12 * k) - this.at(this.x + stand * k - 12 * k), 24 * k) * deg;
      if (gait > 0.001) {
        const u = (this.stride + (side > 0 ? 0 : 0.5)) % 1;
        const way = Math.sign(this.vx);
        const swing = clamp((u - 0.5) * 2);
        const along = way * (u < 0.5 ? 21 - 84 * u : -21 + 42 * smooth(swing));
        const lift = Math.sin(swing * Math.PI) * 11;
        const line = Math.min(this.at(this.x + along * k) / k, body);
        const walk: P = [hip[0] + along, line - ANKLE - lift];
        const roll = u < 0.5 ? way * clamp((u - 0.3) / 0.2) * 24 : way * (24 - 44 * swing);
        return [
          [mix(at[0], walk[0], gait * (1 - up)), mix(at[1], walk[1], gait * (1 - up))],
          mix(mix(tilt, -side * 32, up), roll, gait * (1 - up)),
        ];
      }
      return [at, mix(tilt, -side * 32, up)];
    };
    const [f1, t1] = foot(1);
    const [f2, t2] = foot(-1);
    pose.feet = [f1, f2];
    pose.tilt = [t1, t2];

    const { pen } = this;
    if (pen.state === "held") {
      this.poleY = mix(this.poleY, -94 - w * 6, near(110));
      this.poleA = mix(this.poleA, clamp(-lean * 1.15 - this.tipV * 5, -24, 24), near(80));
      const a = Math.sin(this.tip);
      pose.pole = { at: [hip[0] - a * (this.poleY + 84), hip[1] + this.poleY], angle: this.poleA };
    } else {
      /* Both arms straight out and rowing, or straight up if something is
         coming down. */
      const reach = pen.state === "coming" ? smooth(clamp((pen.t - 0.3) / 0.35)) : 0;
      for (const n of [0, 1] as const) {
        const side = n ? -1 : 1;
        const swing = Math.sin(this.wheel + (n ? 1.9 : 0)) * (0.12 + w * 0.75);
        const a = -0.12 - side * this.tip * 0.9 + swing;
        const goal: P = [
          mix(hip[0] - Math.sin(this.tip) * -59 + side * (25 + Math.cos(a) * 73), hip[0] + side * 62, reach),
          mix(hip[1] - 143 + Math.sin(a) * 73, hip[1] - 204, reach),
        ];
        const e = near(55);
        this.hands[n] = [mix(this.hands[n][0], goal[0], e), mix(this.hands[n][1], goal[1], e)];
      }
      pose.hands = [this.hands[0], this.hands[1]];
    }

    // ---- his face
    let gaze: P = [0, 0];
    if (pen.state === "coming") gaze = [0.25, -1];
    else if (w > 0.3) gaze = [clamp(this.tip * 1.6, -0.5, 0.5), 1];
    else if (this.watch) gaze = this.watch;
    const e = near(90);
    this.look = [mix(this.look[0], gaze[0], e), mix(this.look[1], gaze[1], e)];
    pose.look = [this.look[0], this.look[1]];
    pose.turn = this.look[0] * 0.8;
    pose.nod = this.look[1] * 1.1;
    pose.head = -lean * 0.35;
    pose.mouth = Math.abs(this.tip) > 0.62 ? "scream" : w > 0.3 ? "oh" : "smile";
    pose.wide = smooth(clamp((w - 0.25) / 0.4));
    if (this.time > this.blinkAt + 0.16) this.blinkAt = this.time + 2.2 + 2.4 * Math.abs(Math.sin(this.time * 11));
    pose.blink = w > 0.5 ? 0 : clamp(1 - Math.abs(this.time - this.blinkAt - 0.08) / 0.08);
    return pose;
  }

  /** The line, with `knot` of a knot in it round `where`, `wide` across. */
  path(knot = 0, where = 0.5, wide = 150, phase = 0) {
    const f = (n: number) => n.toFixed(1);
    if (knot < 0.004) {
      let d = `M0 0`;
      // Curves between the points' middles: no corners, except under his feet.
      for (let i = 1; i < NODES - 1; i++) {
        d += `Q${f(i * this.dx)} ${f(this.y[i])} ${f((i + 0.5) * this.dx)} ${f((this.y[i] + this.y[i + 1]) / 2)}`;
      }
      return `${d}L${f(this.length)} 0`;
    }
    let d = "";
    const c = where * this.length;
    const span = Math.min(wide * 3.1, c, this.length - c);
    d = "M0 0";
    for (let x = this.dx; x < c - span; x += this.dx) d += `L${f(x)} ${f(this.at(x))}`;
    for (let i = 0; i <= 220; i++) {
      const t = i / 220;
      const env = Math.sin(Math.PI * t) ** 1.5;
      const a = t * Math.PI * 2;
      const kx = Math.sin(a * 5.2 + 0.4 + phase) * wide + Math.sin(a * 8.7 + 2 - phase * 0.7) * wide * 0.45;
      const ky = Math.cos(a * 6.1 + 1.1 + phase * 0.8) * wide * 0.62 + Math.sin(a * 10.3 - phase) * wide * 0.26;
      const x = c - span + 2 * span * t;
      d += `L${f(mix(x, c + kx, knot * env))} ${f(this.at(x) + ky * knot * env)}`;
    }
    for (let x = c + span + this.dx; x < this.length; x += this.dx) d += `L${f(x)} ${f(this.at(x))}`;
    return `${d}L${f(this.length)} 0`;
  }
}
