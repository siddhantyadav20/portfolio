/** A number that goes after another one, and a little past it. */
export class Spring {
  v = 0;
  constructor(public at = 0, public k = 170, public c = 18) {}
  /** True while it is still going. */
  to(goal: number, dt: number) {
    for (let left = dt; left > 1e-6; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120);
      this.v += ((goal - this.at) * this.k - this.v * this.c) * h;
      this.at += this.v * h;
    }
    const going = Math.abs(goal - this.at) > 1e-3 || Math.abs(this.v) > 1e-3;
    if (!going) {
      this.at = goal;
      this.v = 0;
    }
    return going;
  }
}

/** Calls back every frame with the seconds since the last one, until stopped. */
export function everyFrame(fn: (dt: number, now: number) => void) {
  let was = performance.now();
  let raf = requestAnimationFrame(function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (now - was) / 1000));
    was = now;
    fn(dt, now);
  });
  return () => cancelAnimationFrame(raf);
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => t * t * (3 - 2 * t);
