/** The thread is drawn in this box and stretched to where it is going. */
export const W = 1376;
export const H = 260;

/**
 * A line, `k` of the way into being a knot. 0 is straight.
 *
 * The knot is a few turning circles of different sizes and speeds added up,
 * squeezed into the middle of the line, so that pulling both ends apart is a
 * thing the eye believes. `phase` works it round without undoing it.
 */
export function thread(k: number, phase = 0, points = 260): string {
  if (k < 0.001) return `M0 ${H / 2}L${W} ${H / 2}`;
  let d = "";
  for (let i = 0; i <= points; i++) {
    const t = i / points;
    const env = Math.sin(Math.PI * t) ** 1.6;
    const a = t * Math.PI * 2;
    const kx = Math.sin(a * 5.2 + 0.4 + phase) * 190 + Math.sin(a * 8.7 + 2 - phase * 0.7) * 90;
    const ky = Math.cos(a * 6.1 + 1.1 + phase * 0.8) * 82 + Math.sin(a * 10.3 - phase) * 38;
    const x = W * t * (1 - k * env) + (W * 0.55 + kx) * k * env;
    d += `${i ? "L" : "M"}${x.toFixed(1)} ${(H / 2 + ky * k * env).toFixed(1)}`;
  }
  return d;
}
