import { acquire, burst, stage } from "@/lib/sound";
import type { Hit } from "./ball";

/* The game's own sounds: a low knock for the floor, four partials for the
   iron, and a breath of air for the net. Tuned there, repeated here. */

const last: Record<string, number> = {};

export function noise(what: Hit | "net" | "catch" | "release", hard: number) {
  const voice = acquire();
  if (!voice) return;
  voice.wake();
  const { ctx } = voice;
  const at = ctx.currentTime + 0.005;
  if (at - (last[what] ?? -1) < 0.06) return;
  last[what] = at;

  const tone = (from: number, to: number, level: number, seconds: number, out: AudioNode) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(from, at);
    o.frequency.exponentialRampToValueAtTime(to, at + seconds);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), at + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    o.connect(g).connect(out);
    o.start(at);
    o.stop(at + seconds + 0.02);
  };

  if (what === "floor") {
    const k = Math.min(1, hard / 7);
    if (k < 0.08) return;
    const out = stage(voice, 0.5);
    tone(140, 55, 0.55 * k, 0.14, out);
    burst(ctx, out, { at, seconds: 0.055, level: 0.18 * k, type: "lowpass", hz: 1200, q: 0.7 });
  } else if (what === "rim") {
    const k = Math.min(1, Math.max(0.1, hard / 6));
    const out = stage(voice, 0.42);
    for (const [hz, level] of [[620, 0.22], [1295, 0.12], [1830, 0.09], [2710, 0.05]])
      tone(hz, hz * 0.995, level * k, 0.45, out);
    burst(ctx, out, { at, seconds: 0.04, level: 0.12 * k, type: "highpass", hz: 2500, q: 0.8 });
  } else if (what === "board") {
    const k = Math.min(1, hard / 6);
    const out = stage(voice, 0.4);
    tone(210, 120, 0.4 * k, 0.12, out);
    burst(ctx, out, { at, seconds: 0.05, level: 0.16 * k, type: "bandpass", hz: 900, q: 0.8 });
  } else if (what === "net") {
    const out = stage(voice, 0.6 * hard);
    burst(ctx, out, { at, seconds: 0.3, level: 0.35, type: "bandpass", hz: [4200, 1400], q: 0.9, attack: 0.03 });
  } else {
    const out = stage(voice, what === "catch" ? 0.3 : 0.12);
    burst(ctx, out, { at, seconds: 0.06, level: 0.3, type: "bandpass", hz: [900, 420], q: 0.9 });
  }
}
