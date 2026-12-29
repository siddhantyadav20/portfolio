import { LOGO_PARTS } from "@/content/logo";

/**
 * The mark as something soft. Its anchors are weights on springs, tied to
 * where they belong and to each other, more tightly the closer they are; so a
 * corner comes away in one piece, and the rest of it feels that.
 *
 * No DOM in here. Lengths are the logo's own units.
 */
type P = readonly [number, number];
export type Hold = { kind: "on" | "back" | "fwd"; i: number };

/** Home, and the other anchors; and what stops it ringing for ever. */
const HOME = 150;
const TIE = 520;
const DRAG = 8.5;
/** As far as anything can be pulled. */
const REACH = 62;

export class Jelly {
  readonly parts: readonly { tone: "s" | "y"; from: number; n: number }[];
  readonly on: P[] = [];
  readonly back: (P | null)[] = [];
  readonly fwd: (P | null)[] = [];
  /** How far each anchor is from home, and each handle from its own place. */
  readonly d: Float64Array;
  private readonly v: Float64Array;
  private readonly ties: readonly (readonly [number, number, number])[];
  held: { what: Hold; x: number; y: number } | null = null;

  constructor() {
    this.parts = LOGO_PARTS.map(({ tone, nodes }) => {
      const from = this.on.length;
      for (const n of nodes) {
        this.on.push(n.on);
        this.back.push(n.back);
        this.fwd.push(n.fwd);
      }
      return { tone, from, n: nodes.length };
    });
    const n = this.on.length;
    // Anchors, then the handles into them, then the handles out: x and y each.
    this.d = new Float64Array(n * 6);
    this.v = new Float64Array(n * 6);
    const ties: [number, number, number][] = [];
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const far = Math.hypot(this.on[i][0] - this.on[j][0], this.on[i][1] - this.on[j][1]);
        if (far < 46) ties.push([i, j, Math.exp(-far / 13)]);
      }
    }
    this.ties = ties;
  }

  private slot({ kind, i }: Hold) {
    return (kind === "on" ? 0 : kind === "back" ? 1 : 2) * this.on.length * 2 + i * 2;
  }

  /** Where something is now. A handle goes with its anchor. */
  at(h: Hold): P {
    const rest = h.kind === "on" ? this.on[h.i] : (this[h.kind][h.i] as P);
    const s = this.slot(h);
    const { d } = this;
    const own: P = [rest[0] + d[s], rest[1] + d[s + 1]];
    return h.kind === "on" ? own : [own[0] + d[h.i * 2], own[1] + d[h.i * 2 + 1]];
  }

  /** What is under `x, y`: a handle if it is right there, or else the nearest
      anchor, however far. */
  nearest(x: number, y: number): Hold {
    let best: Hold = { kind: "on", i: 0 };
    let near = Infinity;
    for (let i = 0; i < this.on.length; i++) {
      const [a, b] = this.at({ kind: "on", i });
      const far = Math.hypot(a - x, b - y);
      if (far < near) {
        near = far;
        best = { kind: "on", i };
      }
    }
    for (const kind of ["back", "fwd"] as const) {
      const h: Hold = { kind, i: best.i };
      if (!this[kind][best.i]) continue;
      const [a, b] = this.at(h);
      const far = Math.hypot(a - x, b - y);
      if (far < 4.5 && far < near * 0.8) {
        near = far;
        best = h;
      }
    }
    return best;
  }

  /** A flick, in units a second. */
  pluck(i: number, x: number, y: number) {
    this.v[i * 2] += x;
    this.v[i * 2 + 1] += y;
  }

  /** True while anything is moving. */
  step(seconds: number) {
    const { d, v, held } = this;
    const n = this.on.length;
    const dt = 1 / 240;
    let most = 0;
    for (let left = Math.min(seconds, 0.05); left > 0; left -= dt) {
      for (const [i, j, w] of this.ties) {
        for (const a of [0, 1]) {
          const f = (d[j * 2 + a] - d[i * 2 + a]) * TIE * w * dt;
          v[i * 2 + a] += f;
          v[j * 2 + a] -= f;
        }
      }
      for (let i = 0; i < d.length; i++) v[i] += (-d[i] * (i < n * 2 ? HOME : 260) - v[i] * DRAG) * dt;
      if (held) {
        const s = this.slot(held.what);
        const rest = held.what.kind === "on" ? this.on[held.what.i] : (this[held.what.kind][held.what.i] as P);
        const own = held.what.kind === "on" ? [0, 0] : [d[held.what.i * 2], d[held.what.i * 2 + 1]];
        const x = held.x - rest[0] - own[0];
        const y = held.y - rest[1] - own[1];
        const far = Math.hypot(x, y) || 1;
        const k = (REACH * Math.tanh(far / REACH)) / far;
        v[s] += ((x * k - d[s]) * 3000 - v[s] * 90) * dt;
        v[s + 1] += ((y * k - d[s + 1]) * 3000 - v[s + 1] * 90) * dt;
      }
      for (let i = 0; i < d.length; i++) {
        d[i] += v[i] * dt;
        most = Math.max(most, Math.abs(d[i]), Math.abs(v[i]) * 0.05);
      }
    }
    if (most < 0.004 && !held) {
      d.fill(0);
      v.fill(0);
      return false;
    }
    return true;
  }

  /** One of the three shapes, as a path. */
  path(part: number) {
    const { from, n } = this.parts[part];
    const say = ([x, y]: P) => `${Math.round(x * 100) / 100} ${Math.round(y * 100) / 100}`;
    let out = `M${say(this.at({ kind: "on", i: from }))}`;
    for (let k = 0; k < n; k++) {
      const a = from + k;
      const b = from + ((k + 1) % n);
      const to = say(this.at({ kind: "on", i: b }));
      if (!this.fwd[a] && !this.back[b]) {
        out += k === n - 1 ? "Z" : `L${to}`;
        continue;
      }
      const one = this.fwd[a] ? this.at({ kind: "fwd", i: a }) : this.at({ kind: "on", i: a });
      const two = this.back[b] ? this.at({ kind: "back", i: b }) : this.at({ kind: "on", i: b });
      out += `C${say(one)} ${say(two)} ${to}`;
      if (k === n - 1) out += "Z";
    }
    return out;
  }
}
