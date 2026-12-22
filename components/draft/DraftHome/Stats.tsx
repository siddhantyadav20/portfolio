"use client";

import { useEffect, useRef, useState } from "react";
import type { Case } from "./cases";
import { makeDots, type Box, type Dots } from "./dots";
import styles from "./Stage.module.css";

/** Long enough for the last dot to be back in the picture. */
const BACK = 1350;

const spell = (m: number) => {
  const whole = Math.floor(m);
  return whole < 60 ? `${whole} min` : `${Math.floor(whole / 60)}h ${String(whole % 60).padStart(2, "0")}m`;
};

/**
 * Stats for Nerds: the film comes apart, and every piece of it is something
 * that was counted. Step through the numbers; closing puts the film back.
 *
 * Mounted only while it is open, on a canvas over the film. The words are
 * ordinary text, so all of it is still there without WebGL.
 */
export default function Stats({
  study,
  picture,
  closing,
  onClose,
  onClosed,
}: {
  study: Case;
  picture: () => HTMLVideoElement | HTMLImageElement | null;
  closing: boolean;
  onClose: () => void;
  onClosed: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const dots = useRef<Dots | null>(null);
  const slow = useRef<HTMLSpanElement>(null);
  const fast = useRef<HTMLSpanElement>(null);
  const [at, setAt] = useState(0);
  const beat = study.beats[at];
  const last = at === study.beats.length - 1;
  const sprint = study.beats.reduce((m, b) => (b.shape.kind === "race" ? b.shape.fast : m), 0);
  const race = beat.shape.kind === "race" ? beat.shape : null;

  useEffect(() => {
    const source = picture();
    if (!host.current || !source) return;
    // A new canvas every time: a GL context that has been let go stays gone.
    const board = document.createElement("canvas");
    host.current.append(board);
    const engine = makeDots(board, study.dots, study.accent, (minutes) => {
      if (slow.current) slow.current.textContent = spell(minutes);
      if (fast.current) {
        fast.current.textContent =
          minutes >= sprint ? `${spell(sprint)}. Done.` : spell(minutes);
      }
    });
    if (!engine) {
      board.remove();
      return;
    }
    dots.current = engine;
    const [sw, sh] =
      source instanceof HTMLVideoElement
        ? [source.videoWidth, source.videoHeight]
        : [source.naturalWidth, source.naturalHeight];
    engine.shatter(source, sw, sh);
    return () => {
      dots.current = null;
      engine.destroy();
      board.remove();
    };
    // Mounted once per opening: the study cannot change underneath it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const box = field.current;
    const base = root.current;
    if (!box || !base || closing) return;
    const a = box.getBoundingClientRect();
    const b = base.getBoundingClientRect();
    const where: Box = { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
    // The first one waits for the eye to see that the film has stopped.
    const t = window.setTimeout(() => dots.current?.become(study.beats[at].shape, where), at ? 0 : 260);
    return () => window.clearTimeout(t);
  }, [at, closing, study]);

  useEffect(() => {
    if (!closing) return;
    dots.current?.restore();
    const t = window.setTimeout(onClosed, dots.current ? BACK : 200);
    return () => window.clearTimeout(t);
  }, [closing, onClosed]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight" || e.key === " ") {
        if (last) onClose();
        else setAt(at + 1);
      } else if (e.key === "ArrowLeft") setAt(Math.max(0, at - 1));
      else return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    // Capture, so the arrows count numbers here and not case studies.
    addEventListener("keydown", key, true);
    return () => removeEventListener("keydown", key, true);
  }, [at, last, onClose]);

  return (
    <div ref={root} className={styles.nerds} data-closing={closing || undefined}>
      <div className={styles.night} />
      <div ref={host} className={styles.board} aria-hidden="true" />
      <div ref={field} className={styles.field}>
        {race && !closing && (
          <>
            <span className={styles.lane} data-lane="slow">
              Before <span ref={slow}>0 min</span>
            </span>
            <span className={styles.lane} data-lane="fast">
              WINspect <span ref={fast}>0 min</span>
            </span>
          </>
        )}
      </div>
      <div className={styles.count} data-first={at === 0 || undefined} aria-live="polite">
        <p key={`f${at}`} className={styles.figure}>
          {beat.figure}
        </p>
        <p key={`l${at}`} className={styles.meaning}>
          {beat.line}
        </p>
        <div className={styles.steps}>
          {!last && (
            <button type="button" className={styles.pill} onClick={() => setAt(at + 1)}>
              Next number
            </button>
          )}
          <button type="button" className={last ? styles.pill : styles.quiet} onClick={onClose}>
            Back to the film
          </button>
          <span className={styles.tally}>
            {at + 1}/{study.beats.length}
          </span>
        </div>
      </div>
    </div>
  );
}
