"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { loadSurface, useCanvasOverlay } from "@/components/canvas/useCanvasOverlay";
import { did, thing } from "@/components/chat/visit";
import { useStay } from "@/components/chat/useStay";
import look from "@/components/site/look.module.css";
import { CANVAS_MORPH } from "@/content/canvas";
import { prefetchDiscArt } from "@/lib/discArt";
import { prefersQuiet } from "@/lib/sound";
import { useVisible } from "@/lib/visible";
import { SOFT } from "./pictures";
import { clamp, everyFrame, mix, smooth } from "./spring";
import Piece from "./Piece";
import styles from "./Craft.module.css";

/** Everything the canvas needs, fetched in the moment before the click. */
const ready = () => {
  void loadSurface();
  prefetchDiscArt();
};

/** The board is 3000 square, and the card is a window 1460 of it wide with the
    middle of the "me" corner in the middle. */
const SEEN = 1460;
const HOME = { x: 1797, y: 1291 };
/** Around the neighbourhoods and home again, once, for whoever is watching. */
const TOUR = [{ x: 1790, y: 520 }, HOME];
const BOUNDS = { left: 620, right: 2440, top: 520, bottom: 2060 };

/**
 * The canvas, as a small one of itself, which the real one opens out of.
 * Closing it puts it back, so whoever went in from here comes back to here.
 *
 * It can be pushed around in the card. A press that is not a push is a press
 * on the link to /canvas, which works as one: in a new tab, or with no script.
 */
export default function Space() {
  const card = useRef<HTMLElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const pane = useRef<HTMLSpanElement>(null);
  const { open, Surface, openCanvas, close } = useCanvasOverlay(card);
  useStay(open, "workspace");
  const visible = useVisible(card, "0px");
  const [there, setThere] = useState(false);
  const [near, setNear] = useState(false);
  const cam = useRef({ ...HOME, vx: 0, vy: 0 });
  const hand = useRef<{ x: number; y: number; at: number; far: number } | null>(null);
  const touched = useRef(false);
  const pushed = useRef(false);

  useEffect(() => {
    if (!visible) return;
    // After the page: the still picture is already the card.
    const t = window.setTimeout(() => setNear(true), 700);
    return () => window.clearTimeout(t);
  }, [visible]);

  useEffect(() => {
    const el = card.current;
    if (!el || !there || !visible || open) return;
    const c = cam.current;
    let leg = 0;
    let clock = -2;
    let from = { x: c.x, y: c.y };
    let drawn = "";
    // Held on to: a last frame can come after the card has gone.
    const [world, dots, map] = [board.current!, grid.current!, pane.current!];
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
      const now = `${x.toFixed(2)} ${y.toFixed(2)}`;
      if (now === drawn) return;
      drawn = now;
      world.style.transform = `translate(${x}px, ${y}px)`;
      dots.style.maskPosition = `${x}px ${y}px`;
      map.style.transform = `translate(${((c.x - HOME.x) / 3000) * el.clientWidth * 0.0785}px, ${((c.y - HOME.y) / 3000) * el.clientWidth * 0.0785}px)`;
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
          <Image
            src="/media/craft/workspace.webp"
            alt=""
            width={1104}
            height={792}
            unoptimized
            placeholder="blur"
            blurDataURL={SOFT.workspace}
            preload
            className={styles.picture}
          />
          {near && (
            <div className={styles.world} data-there={there || undefined} aria-hidden="true">
              <div ref={grid} className={styles.grid} />
              <div ref={board} className={styles.board}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/media/craft/workspace-board.webp"
                  alt=""
                  draggable={false}
                  onLoad={() => setThere(true)}
                />
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/media/craft/workspace-buttons.webp" alt="" draggable={false} className={styles.picture} />
              <span ref={pane} className={styles.pane} />
            </div>
          )}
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
