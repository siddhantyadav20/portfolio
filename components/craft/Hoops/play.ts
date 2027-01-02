import { RIM, Net, fly, launch, lob, meet, type Ball, type Hit, type V3 } from "./ball";
import {
  Leather,
  PLATE,
  drawInFront,
  drawNet,
  drawRing,
  drawShadow,
  see,
  size,
  spin,
  upright,
  type Turn,
} from "./view";

/* One player, one basket, and whoever is holding the card down.

   He is the game's own shooter, filmed from it a frame at a time
   (hoops-player.webp), so what is worked out here is only which frame he is on
   and where the ball is once it has left his hand. */

/* --- The film ------------------------------------------------------------ */

const CELL = { w: 218, h: 538, across: 12 } as const;
/** Where a cell goes in the picture. */
const SPOT = { x: 431, y: 500, w: 182, h: 448 } as const;

/** First cell, and when each one is shown, in seconds from the first. */
const evenly = (n: number, dt: number, from = 0) => Array.from({ length: n }, (_, i) => from + i * dt);
const WAIT = { at: 0, t: evenly(6, 0.267) };
const RISE = { at: 6, n: 29 };
const LAND = { at: 35, t: [...evenly(15, 1 / 30), ...evenly(6, 1 / 15, 0.533)] };
const CATCH = { at: 56, t: [...evenly(8, 1 / 30), ...evenly(7, 0.133, 0.3)] };

/** Where the ball is in his hands on the way up: what the meter goes round. */
// prettier-ignore
const HELD: readonly (readonly [number, number])[] = [
  [548, 705], [543, 703], [538, 700], [535, 701], [532, 701], [527, 701], [519, 697], [515, 690],
  [520, 682], [528, 672], [539, 658], [548, 643], [550, 630], [544, 619], [534, 614], [529, 607],
  [527, 602], [527, 596], [521, 591], [514, 588], [512, 582], [512, 578], [515, 576], [518, 574],
  [520, 571], [521, 568], [522, 564], [522, 559], [523, 555],
];

const HAND: V3 = [-0.302, 2.144, 8.071];
const CAUGHT: V3 = [-0.106, 1.713, 8.152];

/* --- The meter: the game's, run slower for somebody who has just met it --- */

/** How long it takes to fill. */
export const FILL = 1.15;
export const IDEAL = 0.64;
export const PERFECT = 0.055;
export const GOOD = 0.13;
/** Let go before this and he never left the floor. */
export const JUMP = 0.4;
/** He cannot hang any longer than this. */
const LATE = 0.88;

/** What a release that was `off` by so much does, and where it goes. */
export function shoot(off: number, random = Math.random): Ball {
  const gauss = () => (random() + random() + random() - 1.5) * 1.15;
  const far = Math.hypot(RIM.x - HAND[0], RIM.z - HAND[2]);
  const ux = (RIM.x - HAND[0]) / far;
  const uz = (RIM.z - HAND[2]) / far;
  const wrong = Math.abs(off);
  const clean = wrong <= PERFECT;
  const past = Math.max(0, wrong - GOOD);
  const near = Math.min(wrong, GOOD) - PERFECT;
  /* Early is short and late is long. Short, it only gets shorter. Long, the ones
     around forty centimetres hit the back of the iron; past that
     they would start going in off the glass, so the worst stop there. */
  const long = clean
    ? 0.03 + gauss() * 0.012
    : off < 0
      ? 0 - near * 2.6 - past * 3 + gauss() * 0.035
      : (past ? 0.4 : 0.14 + near * 1.6) + past * 0.3 + gauss() * 0.022;
  const wide = gauss() * (clean ? 0.01 : 0.045);
  const to: V3 = [RIM.x + ux * long - uz * wide, RIM.y, RIM.z + uz * long + ux * wide];
  return { p: [...HAND], ...launch(HAND, to, 51, 19) };
}

export type Verdict = "perfect" | "in" | "rim" | "early" | "late" | "fake";
export type Phase = "waiting" | "holding" | "faking" | "watching" | "catching";

type Listener = {
  phase(p: Phase): void;
  verdict(v: Verdict, streak: number): void;
  sound(what: Hit | "net" | "catch" | "release", hard: number): void;
};

type Thrown = Ball & {
  turn: Turn;
  age: number;
  /** Seconds since it was finished with. */
  gone: number;
  touched: boolean;
  settled: boolean;
  /** A pass on its way back to him, and how long it takes. */
  pass: number;
};

const RETURN_FROM: V3 = [0.35, 0.7, -1.9];
const RETURN = 0.8;

export class Play {
  phase: Phase = "waiting";
  /** Nobody is holding the card: he is practising by himself. */
  alone = false;
  private t = 0;
  private meter = 0;
  private aim = IDEAL;
  private wanted = false;
  private off = 0;
  private streak = 0;
  private flash = 1;
  private balls: Thrown[] = [];
  private live: Thrown | null = null;
  private next: number | null = null;
  private readonly net = new Net();
  private readonly leather = new Leather();
  private owed = 0;
  private zoom = 0;
  /** The last frame of whatever he was doing, still going as the next begins. */
  private from: { cell: number; left: number } | null = null;
  private cell = 0;

  constructor(
    private readonly gym: CanvasImageSource,
    private readonly film: CanvasImageSource,
    private readonly tell: Listener,
    private readonly still: boolean,
  ) {}

  /* --- Hands ------------------------------------------------------------- */

  press() {
    this.wanted = true;
    if (this.alone) this.handOver();
    else if (this.ready) this.rise();
  }

  /** Somebody wants him in the middle of his own practice: they get him now,
   *  and whatever he had in the air comes down by itself. */
  private handOver() {
    for (const b of this.balls) {
      b.settled = true;
      if (b.pass) b.gone = 9;
    }
    this.live = null;
    this.next = null;
    this.streak = 0;
    this.rise();
  }

  release() {
    this.wanted = false;
    if (this.phase === "holding" && !this.alone) this.letGo();
  }

  /** The finger went off to scroll the page instead: no shot was meant. */
  cancel() {
    this.wanted = false;
    if (this.phase === "holding" && !this.alone) this.go("faking");
  }

  /** One by himself. Mostly good, because he is. */
  practise() {
    if (this.phase !== "waiting") return;
    this.alone = true;
    const r = Math.random();
    this.aim = IDEAL + (r < 0.62 ? 0 : (Math.random() < 0.5 ? -1 : 1) * (0.07 + Math.random() * 0.1));
    this.rise();
  }

  get ready() {
    return this.phase === "waiting" || (this.phase === "catching" && this.t > 0.3);
  }

  private go(p: Phase) {
    this.from = { cell: this.cell, left: 0.12 };
    this.phase = p;
    this.t = 0;
    this.tell.phase(p);
  }

  private rise() {
    this.meter = 0;
    if (this.wanted) this.alone = false;
    this.go("holding");
  }

  private letGo() {
    // Held past the end is still one shot, and not the start of another.
    this.wanted = false;
    if (this.meter < JUMP) {
      this.go("faking");
      this.tell.verdict("fake", (this.streak = 0));
      return;
    }
    this.off = this.meter - IDEAL;
    this.flash = Math.abs(this.off) <= PERFECT ? 0 : 1;
    this.live = {
      ...shoot(this.off),
      turn: upright(),
      age: 0,
      gone: 0,
      touched: false,
      settled: false,
      pass: 0,
    };
    this.balls.push(this.live);
    this.tell.sound("release", 1);
    this.next = null;
    this.go("watching");
  }

  private call(b: Thrown, made: boolean) {
    if (b !== this.live || b.settled) return;
    b.settled = true;
    this.next = 0.3;
    const wrong = Math.abs(this.off);
    if (made) {
      this.streak += 1;
      this.tell.sound("net", b.touched ? 0.6 : 1);
    } else this.streak = 0;
    const v: Verdict = made
      ? b.touched || wrong > PERFECT
        ? "in"
        : "perfect"
      : wrong <= GOOD
        ? "rim"
        : this.off < 0
          ? "early"
          : "late";
    this.tell.verdict(v, this.streak);
  }

  /* --- Time -------------------------------------------------------------- */

  tick(dt: number) {
    this.t += dt;
    this.flash = Math.min(1, this.flash + dt * 1.9);
    if (this.from && (this.from.left -= dt) <= 0) this.from = null;

    if (this.phase === "holding") {
      this.meter += dt / FILL;
      if (this.alone ? this.meter >= this.aim : this.meter >= LATE) this.letGo();
    } else if (this.phase === "faking") {
      this.meter -= (dt / FILL) * 2.4;
      if (this.meter <= 0) this.go("waiting");
    } else if (this.phase === "catching" && this.t > 1.15) this.go("waiting");

    if (this.phase === "watching" && this.next !== null && (this.next -= dt) <= 0) {
      this.next = null;
      this.balls.push({
        p: [...RETURN_FROM],
        ...lob(RETURN_FROM, CAUGHT, RETURN),
        turn: upright(),
        age: 0,
        gone: 0,
        touched: false,
        settled: true,
        pass: RETURN,
      });
    }

    this.owed += dt;
    for (; this.owed >= 1 / 240; this.owed -= 1 / 240) this.step(1 / 240);

    const near = this.live && !this.still && this.phase === "watching" ? 1 : 0;
    // In with the shot, out with the pass.
    this.zoom += (near - this.zoom) * (1 - Math.exp(-dt * (near ? 1.9 : 2.8)));
  }

  private step(dt: number) {
    for (const b of this.balls) {
      const y = b.p[1];
      b.age += dt;
      fly(b, dt);
      spin(b.turn, b.w, dt);
      if (b.pass) {
        if (b.age >= b.pass) {
          b.gone = 9;
          this.tell.sound("catch", 1);
          this.live = null;
          this.go("catching");
          if (this.wanted) this.t = 0.12;
        }
        continue;
      }
      meet(b, (what, hard) => {
        if (what !== "floor") b.touched = true;
        this.tell.sound(what, hard);
      });
      const inside = Math.hypot(b.p[0] - RIM.x, b.p[2] - RIM.z);
      if (y >= RIM.y && b.p[1] < RIM.y && inside < RIM.r - 0.025) this.call(b, true);
      else if (b.age > 0.6 && b.p[1] < RIM.y - 0.35 && b.v[1] < 0) this.call(b, false);
      else if (b.age > 4) this.call(b, false);
      if (b.settled) b.gone += dt;
    }
    this.balls = this.balls.filter((b) => b.gone < 2);
    if (this.phase === "catching" && this.wanted && this.ready) this.rise();
    // One ball is ever at the net.
    this.net.step(dt, this.live && this.live.gone < 1.2 ? this.live.p : null);
  }

  /* --- The picture -------------------------------------------------------- */

  /** Which cell, and how far into the one after it. */
  private pose(): [number, number, number] {
    const along = (reel: { at: number; t: number[] }, t: number): [number, number, number] => {
      const last = reel.t.length - 1;
      let i = 0;
      while (i < last && reel.t[i + 1] <= t) i++;
      if (i === last) return [reel.at + last, reel.at + last, 0];
      return [reel.at + i, reel.at + i + 1, (t - reel.t[i]) / (reel.t[i + 1] - reel.t[i])];
    };
    switch (this.phase) {
      case "waiting": {
        // There and back: a breath.
        const whole = WAIT.t[WAIT.t.length - 1];
        const t = this.still ? 0 : this.t % (whole * 2);
        return along(WAIT, t > whole ? whole * 2 - t : t);
      }
      case "holding":
      case "faking": {
        const f = Math.min(RISE.n - 1, Math.max(0, (this.meter / IDEAL) * (RISE.n - 1)));
        const i = Math.floor(f);
        return [RISE.at + i, RISE.at + Math.min(RISE.n - 1, i + 1), f - i];
      }
      case "watching":
        return along(LAND, this.t);
      case "catching":
        return along(CATCH, this.t);
    }
  }

  private frame(c: CanvasRenderingContext2D, cell: number, alpha: number) {
    c.globalAlpha = alpha;
    c.drawImage(
      this.film,
      (cell % CELL.across) * CELL.w,
      Math.floor(cell / CELL.across) * CELL.h,
      CELL.w,
      CELL.h,
      SPOT.x,
      SPOT.y,
      SPOT.w,
      SPOT.h,
    );
    c.globalAlpha = 1;
  }

  /** Into a canvas of `w` by `h`, filled the way the still picture fills it. */
  draw(c: CanvasRenderingContext2D, w: number, h: number) {
    const k = Math.max(w / PLATE.w, h / PLATE.h);
    const s = 1 + 0.34 * this.zoom;
    // Leaning towards the basket, and never past the edge of the picture.
    const hold = (at: number, full: number, seen: number) =>
      Math.min(full - seen / 2, Math.max(seen / 2, at));
    const vw = w / (k * s);
    const vh = h / (k * s);
    const x = hold(PLATE.w / 2 + 70 * this.zoom, PLATE.w, vw);
    const y = hold(PLATE.h * 0.62 - 20 * this.zoom, PLATE.h, vh);
    c.setTransform(k * s, 0, 0, k * s, (vw / 2 - x) * k * s, (vh / 2 - y) * k * s);
    c.drawImage(this.gym, 0, 0, PLATE.w, PLATE.h);

    const hoop = see([RIM.x, RIM.y, RIM.z])[2];
    // Farthest first, so each is over what it is in front of.
    const order = this.balls
      .map((b) => ({ b, at: see(b.p) }))
      .sort((p, q) => q.at[2] - p.at[2]);
    let hung = false;
    for (const { b, at } of order) {
      const fade = b.pass ? 1 : 1 - Math.max(0, (b.gone - 1.2) / 0.8);
      const by = Math.hypot(b.p[0] - RIM.x, b.p[2] - RIM.z) < 0.7 && Math.abs(b.p[1] - RIM.y + 0.2) < 0.8;
      c.globalAlpha = Math.max(0, fade);
      drawShadow(c, b);
      if (!hung && by) {
        c.globalAlpha = 1;
        drawNet(c, this.net, at[2], false);
      } else if (!hung && at[2] < hoop) {
        c.globalAlpha = 1;
        drawNet(c, this.net, 0, false);
        hung = true;
      }
      c.globalAlpha = Math.max(0, fade);
      const { canvas, half } = this.leather.paint(size(at[2]) * k * s, b.turn, at[0], at[1]);
      const u = half / (k * s);
      c.drawImage(canvas, at[0] - u, at[1] - u, u * 2, u * 2);
      drawInFront(c, this.gym, at[2]);
      if (!hung && by) {
        c.globalAlpha = 1;
        drawRing(c, at[2]);
        drawNet(c, this.net, at[2], true);
        hung = true;
      }
    }
    c.globalAlpha = 1;
    if (!hung) drawNet(c, this.net, 0, false);

    const [a, b, mix] = this.pose();
    this.cell = mix < 0.5 ? a : b;
    this.frame(c, a, 1);
    // Only the slow ones are worth mixing: on the fast ones it is a smear.
    if (mix > 0 && (this.phase === "waiting" || this.phase === "catching")) this.frame(c, b, mix);
    if (this.from) this.frame(c, this.from.cell, this.from.left / 0.12);

    if (!this.alone) this.ring(c);
  }

  private ring(c: CanvasRenderingContext2D) {
    const up = this.phase === "holding";
    if (!up && this.flash >= 1) return;
    const at = HELD[Math.min(28, Math.max(0, Math.round((this.meter / IDEAL) * 28)))];
    const top = -Math.PI / 2;
    const turn = Math.PI * 2;
    c.lineCap = "butt";
    if (!up) {
      const o = 1 - (1 - this.flash) ** 3;
      c.globalAlpha = 1 - this.flash;
      c.strokeStyle = "#5dff8f";
      c.lineWidth = 7 * (1 - o) + 1;
      c.beginPath();
      c.arc(at[0], at[1], 50 + 46 * o, 0, turn);
      c.stroke();
      c.globalAlpha = 1;
      return;
    }
    const inn = Math.min(1, this.t / 0.14);
    const r = 50 + 10 * (1 - inn);
    c.globalAlpha = inn;
    const arc = (from: number, to: number, w: number, colour: string) => {
      c.beginPath();
      c.arc(at[0], at[1], r, top + from * turn, top + to * turn);
      c.lineWidth = w;
      c.strokeStyle = colour;
      c.stroke();
    };
    const on = Math.abs(this.meter - IDEAL) <= PERFECT;
    arc(0, 1, 9, "rgb(12 8 5 / 0.5)");
    arc(IDEAL - PERFECT, IDEAL + PERFECT, 9, on ? "#a6ffc1" : "#3ddc74");
    arc(0, Math.min(1, this.meter), on ? 9 : 5, on ? "#5dff8f" : "#ffffff");
    c.globalAlpha = 1;
  }
}
