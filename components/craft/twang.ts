import { acquire, prefersQuiet, stage } from "@/lib/sound";

let last = 0;

/** Something springy let go of: a string, near enough. `hard` is 0 to 1. */
export function twang(hz: number, hard: number, seconds = 0.9) {
  if (prefersQuiet() || hard < 0.04) return;
  const voice = acquire();
  if (!voice) return;
  voice.wake();
  const { ctx } = voice;
  const at = ctx.currentTime + 0.004;
  if (at - last < 0.03) return;
  last = at;
  const out = stage(voice, 0.2 * Math.min(1, hard));
  // The higher a partial, the sooner it is gone. That is what a pluck is.
  for (const [n, level] of [[1, 1], [2, 0.42], [3.01, 0.24], [4.03, 0.1]]) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const long = seconds / n ** 0.7;
    o.type = n === 1 ? "triangle" : "sine";
    // Sharp while it is stretched, and down to its note.
    o.frequency.setValueAtTime(hz * n * (1 + 0.03 * hard), at);
    o.frequency.exponentialRampToValueAtTime(hz * n, at + 0.09);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(level, at + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, at + long);
    o.connect(g).connect(out);
    o.start(at);
    o.stop(at + long + 0.02);
  }
}
