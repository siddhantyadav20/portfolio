"use client";

import { useEffect, useRef, useState, type ComponentType, type CSSProperties } from "react";
import { loadSurface, useCanvasOverlay } from "@/components/canvas/useCanvasOverlay";
import { did, thing } from "@/components/chat/visit";
import { useStay } from "@/components/chat/useStay";
import look from "@/components/site/look.module.css";
import { CANVAS_MORPH, HOME } from "@/content/canvas";
import { prefetchDiscArt } from "@/lib/discArt";
import { prefersQuiet } from "@/lib/sound";
import { useVisible } from "@/lib/visible";
import { clamp, everyFrame, mix, smooth } from "./spring";
import Piece from "./Piece";
import styles from "./Craft.module.css";

/** Everything the canvas needs, fetched in the moment before the click. */
const ready = () => {
  void loadSurface();
  prefetchDiscArt();
};

/** How much of the board the card is a window onto, across. */
const SEEN = 1460;
/** About what that comes to, for the size of the pictures on it. */
const SCALE = 402 / SEEN;
/** Around the neighbourhoods and home again, once, for whoever is watching. */
const TOUR = [{ x: 1790, y: 520 }, HOME];
const BOUNDS = { left: 620, right: 2440, top: 520, bottom: 2060 };

/**
 * The canvas, as a small one of itself, which the real one opens out of.
 * Closing it puts it back, so whoever went in from here comes back to here.
 *
 * It is the same board the old homepage's card has (CanvasWorld), and not a
 * picture of one: it is in the theme the page is in, and whatever is put on the
 * canvas is on it. It comes when somebody is nearly here.
 *
 * It can be pushed around in the card. A press that is not a push is a press
 * on the link to /canvas, which works as one: in a new tab, or with no script.
 */
export default function Space() {
  const card = useRef<HTMLElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const { open, Surface, openCanvas, close } = useCanvasOverlay(card);
  useStay(open, "workspace");
  const visible = useVisible(card, "0px");
  const near = useVisible(card, "700px");
  const [World, setWorld] = useState<ComponentType<{ scale: number; style: CSSProperties }> | null>(null);
  const there = World !== null;
  const cam = useRef({ ...HOME, vx: 0, vy: 0 });
  const hand = useRef<{ x: number; y: number; at: number; far: number } | null>(null);
  const touched = useRef(false);
  const pushed = useRef(false);

  useEffect(() => {
    if (!near || there) return;
    let off = false;
    void import("@/components/canvas/CanvasWorld").then((m) => {
      if (!off) setWorld(() => m.default);
    });
    const line = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (!line?.saveData) prefetchDiscArt();
    return () => {
      off = true;
    };
  }, [near, there]);

  useEffect(() => {
    const el = card.current;
    if (!el || !there || !visible || open) return;
    const c = cam.current;
    let leg = 0;
    let clock = -2;
    let from = { x: c.x, y: c.y };
    let drawn = "";
    // Held on to: a last frame can come after the card has gone.
    const [world, dots] = [board.current!, grid.current!];
    const quiet = prefersQuiet();
    return everyFrame((dt) => {
      if (!touched.current && !quiet && leg < TOUR.length) {
        clock += dt;
        const k = smooth(clamp(clock / 2));
        c.x = mix(from.x, TOUR[leg].x, k);
        c.y = mix(from.y, TOUR[leg].y, k);
        if (clock > 3.6) {
          from = TOUR[leg++];
          clock = 0;
        }
      } else if (!hand.current) {
        // Let go of, it slides on; off the edge, it comes back.
        const back = { x: clamp(c.x, BOUNDS.left, BOUNDS.right) - c.x, y: clamp(c.y, BOUNDS.top, BOUNDS.bottom) - c.y };
        const slow = Math.exp(-dt * 3.4);
        c.vx = c.vx * slow + back.x * 60 * dt;
        c.vy = c.vy * slow + back.y * 60 * dt;
        if (back.x) c.vx *= Math.exp(-dt * 11);
        if (back.y) c.vy *= Math.exp(-dt * 11);
        c.x += c.vx * dt;
        c.y += c.vy * dt;
      }
      const k = el.clientWidth / SEEN;
      const x = el.clientWidth / 2 - c.x * k;
      const y = el.clientHeight / 2 - c.y * k;
      const now = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${k})`;
      if (now === drawn) return;
      drawn = now;
      world.style.transform = now;
      dots.style.maskPosition = `${x}px ${y}px`;
    });
  }, [there, visible, open]);

  const lift = () => {
    hand.current = null;
  };

  return (
    <>
      <Piece
        half
        name="WorkSpace"
        line="My desk, without edges. Push it around."
        action={
          <a
            href="/canvas"
            className={`${look.glass} ${styles.go}`}
            draggable={false}
            onPointerEnter={ready}
            onPointerDown={ready}
            onFocus={ready}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              touched.current = true;
              void openCanvas();
            }}
          >
            Open it
          </a>
        }
      >
        <article
          ref={card}
          {...thing("workspace")}
          className={`${styles.card} ${styles.space}`}
          data-press=""
          style={open ? undefined : { viewTransitionName: CANVAS_MORPH }}
          onDragStart={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            pushed.current = false;
            if (e.button || !there) return;
            hand.current = { x: e.clientX, y: e.clientY, at: e.timeStamp, far: 0 };
          }}
          onPointerMove={(e) => {
            const h = hand.current;
            if (!h) return;
            const dx = e.clientX - h.x;
            const dy = e.clientY - h.y;
            h.far += Math.hypot(dx, dy);
            if (!pushed.current && h.far < 5) {
              h.x = e.clientX;
              h.y = e.clientY;
              return;
            }
            if (!pushed.current) {
              pushed.current = true;
              touched.current = true;
              did("workspace-moved");
              e.currentTarget.setPointerCapture(e.pointerId);
            }
            const k = SEEN / e.currentTarget.clientWidth;
            const c = cam.current;
            // It gets heavy past the edge.
            const slack = (v: number, a: number, b: number) => (v < a || v > b ? 0.35 : 1);
            const x = -dx * k * slack(c.x, BOUNDS.left, BOUNDS.right);
            const y = -dy * k * slack(c.y, BOUNDS.top, BOUNDS.bottom);
            c.x += x;
            c.y += y;
            const dt = Math.max(4, e.timeStamp - h.at) / 1000;
            c.vx = mix(c.vx, x / dt, 0.4);
            c.vy = mix(c.vy, y / dt, 0.4);
            h.x = e.clientX;
            h.y = e.clientY;
            h.at = e.timeStamp;
          }}
          onPointerUp={(e) => {
            // Held still before it was let go of: it stays.
            if (hand.current && e.timeStamp - hand.current.at > 80) cam.current.vx = cam.current.vy = 0;
            lift();
          }}
          onPointerCancel={lift}
          onClickCapture={(e) => {
            if (!pushed.current) return;
            pushed.current = false;
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          <div className={styles.desk} data-there={there || undefined} data-idle={!visible || undefined} aria-hidden="true">
            <div ref={grid} className={styles.grid} />
            <div ref={board} className={styles.board}>
              {/* What moves is round it, so it is not a layer of its own. */}
              {World && <World scale={SCALE} style={{ willChange: "auto" }} />}
            </div>
          </div>
          <a
            href="/canvas"
            className={styles.cover}
            tabIndex={-1}
            draggable={false}
            onPointerEnter={ready}
            onPointerDown={ready}
            onFocus={ready}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              touched.current = true;
              void openCanvas();
            }}
          >
            <span className="srOnly">Open the WorkSpace</span>
          </a>
        </article>
      </Piece>
      {open && Surface && <Surface onClose={close} />}
    </>
  );
}
