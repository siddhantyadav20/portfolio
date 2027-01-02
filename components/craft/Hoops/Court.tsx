"use client";

import { useEffect, useRef, useState } from "react";
import { did } from "@/components/chat/visit";
import { prefersQuiet } from "@/lib/sound";
import { useVisible } from "@/lib/visible";
import craft from "../Craft.module.css";
import { noise } from "./noise";
import { Play, type Phase, type Verdict } from "./play";
import styles from "./Hoops.module.css";

const SAID: Record<Verdict, string> = {
  perfect: "Perfect",
  in: "Good",
  rim: "Rimmed out",
  early: "Too early",
  late: "Too late",
  fake: "Hold it longer",
};

const load = async (src: string) => {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
};

/** How many he takes by himself before he waits to be asked. */
const WARMUP = 4;

/**
 * The court, over the still picture of it: hold anywhere to shoot.
 *
 * It arrives once the page has, and until then the picture is the card. `on`
 * is false while the whole game is open over it.
 */
export default function Court({ on }: { on: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const play = useRef<Play | null>(null);
  const [there, setThere] = useState(false);
  const [phase, setPhase] = useState<Phase>("waiting");
  const [said, setSaid] = useState<{ text: string; good: boolean; n: number } | null>(null);
  const [asked, setAsked] = useState(false);
  const visible = useVisible(canvas, "120px");
  const running = visible && on;

  useEffect(() => {
    if (!visible || play.current) return;
    let off = false;
    const start = async () => {
      const [gym, film] = await Promise.all([
        load("/media/craft/hoops-gym.webp"),
        load("/media/craft/hoops-player.webp"),
      ]);
      if (off || play.current) return;
      const mine: Play = new Play(
        gym,
        film,
        {
          phase: setPhase,
          verdict: (v, streak) => {
            if (mine.alone) return;
            if (v !== "fake") did("hoops-shots");
            if (v === "perfect" || v === "in") did("hoops-made");
            const run = streak > 1 ? `${streak} in a row` : "";
            setSaid((was) => ({
              text: v === "perfect" && run ? `${SAID[v]}, ${run}` : run || SAID[v],
              good: v === "perfect" || v === "in",
              n: (was?.n ?? 0) + 1,
            }));
          },
          // By himself he is quiet: a page should not start making noises.
          sound: (what, hard) => {
            if (!mine.alone) noise(what, hard);
          },
        },
        prefersQuiet(),
      );
      play.current = mine;
      setThere(true);
    };
    // A card with no court in it is still the picture and the way into the game.
    void start().catch(() => {});
    return () => {
      off = true;
    };
  }, [visible]);

  useEffect(() => {
    const el = canvas.current;
    const p = play.current;
    if (!there || !running || !el || !p) return;
    const c = el.getContext("2d");
    if (!c) return;

    const fit = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      el.width = Math.round(el.clientWidth * dpr);
      el.height = Math.round(el.clientHeight * dpr);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);

    const alone = !prefersQuiet() && !asked;
    let left = alone ? WARMUP : 0;
    let rest = 1.1;
    let was = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, Math.max(0, (now - was) / 1000));
      was = now;
      p.tick(dt);
      if (left && p.phase === "waiting" && (rest -= dt) <= 0) {
        left -= 1;
        rest = 1.3;
        p.practise();
      }
      c.imageSmoothingQuality = "high";
      p.draw(c, el.width, el.height);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [there, running, asked]);

  useEffect(() => {
    if (!said) return;
    const t = window.setTimeout(() => setSaid(null), 2600);
    return () => window.clearTimeout(t);
  }, [said]);

  const press = () => {
    setAsked(true);
    setSaid(null);
    play.current?.press();
  };

  // Nothing to say while it is in the air.
  const hint =
    phase === "holding" && asked
      ? "Let go on the green"
      : (said?.text ?? (phase === "watching" && asked ? "" : "Hold to shoot"));

  return (
    <>
      <canvas ref={canvas} aria-hidden="true" className={styles.court} data-there={there || undefined} />
      <button
        type="button"
        className={styles.hands}
        aria-label="Take a shot: hold, and let go on the green"
        disabled={!there}
        onPointerDown={(e) => {
          if (e.button) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          press();
        }}
        onPointerUp={() => play.current?.release()}
        onPointerCancel={() => play.current?.cancel()}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key !== " " && e.key !== "Enter") return;
          e.preventDefault();
          if (!e.repeat) press();
        }}
        onKeyUp={(e) => {
          if (e.key === " " || e.key === "Enter") play.current?.release();
        }}
        onBlur={() => play.current?.cancel()}
      />
      <p className={`${craft.hint} ${styles.hint}`} aria-hidden="true">
        <span className={styles.said} key={hint + (said?.n ?? 0)} data-good={(said?.good && phase !== "holding") || undefined}>
          {hint}
        </span>
      </p>
      <p className="srOnly" role="status">
        {said?.text}
      </p>
    </>
  );
}
