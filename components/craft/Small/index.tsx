"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { widgets } from "@/content/canvas";
import type { Thing } from "@/components/chat/context";
import { did, thing } from "@/components/chat/visit";
import { useMediaQuery, useMounted } from "@/lib/clientValue";
import { useVisible } from "@/lib/visible";
import craft from "../Craft.module.css";
import { clamp } from "../spring";
import styles from "./Small.module.css";

const ScratchCard = dynamic(() => import("@/components/canvas/widgets/ScratchCard"), { ssr: false });
const DrawingCanvas = dynamic(() => import("@/components/canvas/widgets/DrawingCanvas"), { ssr: false });
const Sticker = dynamic(() => import("@/components/canvas/widgets/Sticker"), { ssr: false });
const Desk = dynamic(() => import("./Desk"), { ssr: false });

/** Three things off the canvas, at the size of a card. They are the canvas's
    own, 320 square, and made smaller here. */
function Piece({ id, name, className, children }: { id: Thing; name: string; className?: string; children: (visible: boolean) => ReactNode }) {
  const card = useRef<HTMLElement>(null);
  const mounted = useMounted();
  const near = useVisible(card, "500px") && mounted;
  const visible = useVisible(card, "0px");
  // Once it is here it stays: what somebody has drawn is theirs.
  const [kept, setKept] = useState(false);
  if (near && !kept) setKept(true);
  return (
    <article ref={card} {...thing(id)} className={`${craft.card} ${craft.small} ${className ?? ""}`}>
      <h2 className="srOnly">{name}</h2>
      <div className={styles.shrunk}>{kept && children(visible)}</div>
    </article>
  );
}

/** Scratch it for a brief, and sketch the brief. */
export function Scratch() {
  return (
    <>
      <Piece id="scratch-card" name="A scratch card with a design brief on it" className={styles.ticket}>
        {() => <ScratchCard />}
      </Piece>
      <Desk />
    </>
  );
}

/**
 * Somewhere to draw. On a touch screen it is asleep until it is tapped: awake
 * it takes every touch for ink, and it would be in the way of the page.
 */
export function Draw() {
  const touch = useMediaQuery("(pointer: coarse)");
  const [awake, setAwake] = useState(false);
  return (
    <Piece id="drawing-pad" name="A pad to draw on">
      {(visible) => (
        <>
          <div
            style={{ display: "contents" }}
            onPointerDownCapture={(e) => {
              if (!(e.target as Element).closest("button")) did("drew");
            }}
          >
            <DrawingCanvas />
          </div>
          {touch && !(awake && visible) && (
            <Sleep
              gone={!visible}
              onGone={() => setAwake(false)}
              onWake={() => setAwake(true)}
            />
          )}
        </>
      )}
    </Piece>
  );
}

function Sleep({ gone, onGone, onWake }: { gone: boolean; onGone: () => void; onWake: () => void }) {
  useEffect(() => {
    if (gone) onGone();
  }, [gone, onGone]);
  return (
    <button type="button" className={styles.sleep} onClick={onWake}>
      <span>Tap to draw</span>
    </button>
  );
}

const SHEET = widgets.flatMap((w) => (w.kind === "sticker" ? [w] : []));
/** Where each is stuck to begin with, and which way round. */
const STUCK = [[12, 16, 6], [166, 8, -6], [8, 166, -8], [164, 176, 8]] as const;

/** The canvas's stickers, on a sheet. Each does its own move when touched, and
    can be stuck anywhere on it. */
export function Stickers() {
  return (
    <Piece id="stickers" name="A sheet of stickers" className={styles.sheet}>
      {() => SHEET.map((s, i) => <Stuck key={s.id} n={i}>{<Sticker label={s.label} art={s.art} effect={s.effect} />}</Stuck>)}
    </Piece>
  );
}

let top = 1;
function Stuck({ n, children }: { n: number; children: ReactNode }) {
  const [x0, y0, tilt] = STUCK[n % STUCK.length];
  const el = useRef<HTMLDivElement>(null);
  const at = useRef({ x: x0 as number, y: y0 as number });
  const hand = useRef<{ x: number; y: number; far: number } | null>(null);
  const [held, setHeld] = useState(false);
  const dragged = useRef(false);

  const drop = () => {
    hand.current = null;
    setHeld(false);
  };
  return (
    <div
      ref={el}
      className={styles.stuck}
      data-held={held || undefined}
      style={{ left: x0, top: y0, rotate: `${tilt}deg` }}
      onDragStart={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        dragged.current = false;
        if (e.button) return;
        hand.current = { x: e.clientX, y: e.clientY, far: 0 };
      }}
      onPointerMove={(e) => {
        const h = hand.current;
        const box = el.current;
        if (!h || !box) return;
        const k = 320 / box.parentElement!.getBoundingClientRect().width;
        h.far += Math.hypot(e.clientX - h.x, e.clientY - h.y);
        if (h.far < 5) return;
        if (!dragged.current) {
          dragged.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          box.style.zIndex = String(++top);
          setHeld(true);
          did("stickers-moved");
        }
        at.current = {
          x: clamp(at.current.x + (e.clientX - h.x) * k, -34, 210),
          y: clamp(at.current.y + (e.clientY - h.y) * k, -34, 210),
        };
        h.x = e.clientX;
        h.y = e.clientY;
        box.style.left = `${at.current.x}px`;
        box.style.top = `${at.current.y}px`;
      }}
      onPointerUp={drop}
      onPointerCancel={drop}
      onClickCapture={(e) => {
        if (dragged.current) e.stopPropagation();
      }}
    >
      {children}
    </div>
  );
}
