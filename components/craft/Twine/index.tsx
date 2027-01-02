"use client";

import { useEffect, useRef, useState } from "react";
import { Tightrope } from "@/components/draft/DraftHome/tightrope";
import { did, thing } from "@/components/chat/visit";
import { prefersQuiet } from "@/lib/sound";
import { useVisible } from "@/lib/visible";
import craft from "../Craft.module.css";
import Piece from "../Piece";
import { clamp, everyFrame, smooth, Spring } from "../spring";
import { twang } from "../twang";
import styles from "./Twine.module.css";

/** How far down the card the line is, of 180: the words are under it. */
const LINE = 80;
/** How far you have to pull it to have the knot out, as a part of the card. */
const PULL = 0.36;
/** A pentatonic, so that no two places on it argue. Hz, left to right. */
const NOTES = [110, 130.8, 146.8, 164.8, 196, 220, 261.6, 293.7, 329.6, 392, 440, 523.3];

/** What the server draws, and what is there until there is a size to draw it
    at. The card's own shape, on both. */
const FIRST = new Tightrope(852, 426, 1, 10).path(1, 0.5, 74);

/**
 * The knotty line from the homepage, by itself. It is in a knot. Pull it, and
 * it comes straight; straight, it is a string, and each part of it has a note.
 * Leave it and it ties itself up again.
 */
export default function Twine() {
  const card = useRef<HTMLElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const line = useRef<SVGPathElement>(null);
  const [state, setState] = useState<"knot" | "pulling" | "string">("knot");
  const visible = useVisible(card, "0px");
  const rope = useRef<Tightrope | null>(null);
  /** How much of a knot it is in, 1 to 0. */
  const knot = useRef(new Spring(1, 110, 12));
  const goal = useRef(1);
  const hand = useRef<{ x: number; y: number } | null>(null);
  const seen = useRef<{ x: number; y: number; at: number } | null>(null);
  const quietFor = useRef(0);

  const straight = state === "string";

  useEffect(() => {
    const el = svg.current;
    const box = card.current;
    if (!el || !box || !visible) return;
    let w = 0;
    const fit = () => {
      const u = box.clientHeight / 180;
      w = Math.round(box.clientWidth / u);
      el.setAttribute("viewBox", `0 ${-LINE} ${w} 180`);
      if (rope.current?.length !== w) rope.current = new Tightrope(w, w / 2, 1, 10);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    // Held on to: a last frame can come after the card has gone.
    const drawn = line.current!;
    const calm = prefersQuiet();
    let turn = 0;
    const stop = everyFrame((dt) => {
      const r = rope.current!;
      if (goal.current === 0 && !hand.current) {
        quietFor.current += dt;
        if (quietFor.current > 9) {
          goal.current = 1;
          setState("knot");
        }
      }
      knot.current.to(goal.current, dt);
      if (!calm && knot.current.at > 0.02) turn += dt * 0.5;
      r.step(dt);
      drawn.setAttribute("d", r.path(clamp(knot.current.at, 0, 1.15), 0.5, Math.min(74, w * 0.13), Math.sin(turn) * 0.35));
    });
    return () => {
      ro.disconnect();
      stop();
    };
  }, [visible]);

  const place = (e: React.PointerEvent) => {
    const box = svg.current!.getBoundingClientRect();
    const u = box.height / 180;
    return { x: (e.clientX - box.left) / u, y: (e.clientY - box.top) / u - LINE, at: e.timeStamp };
  };
  const note = (x: number, hard: number) => {
    const n = NOTES[clamp(Math.floor((x / rope.current!.length) * NOTES.length), 0, NOTES.length - 1)];
    twang(n, hard, 1.5);
    quietFor.current = 0;
  };
  const free = () => {
    const r = rope.current!;
    goal.current = 0;
    quietFor.current = 0;
    r.grab = null;
    r.pluck(r.length / 2, -900);
    setState("string");
    did("knot-out");
    note(r.length * 0.45, 1);
  };
  const up = (e: React.PointerEvent) => {
    const r = rope.current;
    if (!r || !hand.current) return;
    if (straight) {
      did("string-played");
      const p = place(e);
      note(r.grab?.x ?? p.x, clamp(Math.abs(r.grab?.y ?? 40) / 55, 0.25, 1));
    } else {
      goal.current = 1;
      setState("knot");
    }
    r.grab = null;
    hand.current = null;
  };

  return (
    <Piece name="Knotty line" line="Pull the knot out and it becomes an instrument, with twelve notes along it.">
      <article ref={card} {...thing("knot")} className={`${craft.card} ${craft.paper} ${craft.twine}`}>
        <svg ref={svg} viewBox={`0 ${-LINE} 852 180`} className={styles.picture} aria-hidden="true">
          <path ref={line} d={FIRST} className={styles.twine} />
        </svg>
        <button
          type="button"
          className={styles.hands}
          data-string={straight || undefined}
          aria-label={straight ? "Pluck the line" : "Pull the line straight"}
          onPointerDown={(e) => {
            if (e.button || !rope.current) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            const p = place(e);
            hand.current = p;
            if (straight) rope.current.grab = { x: p.x, y: clamp(p.y, -70, 70) };
            else setState("pulling");
          }}
          onPointerMove={(e) => {
            const r = rope.current;
            if (!r) return;
            const p = place(e);
            if (hand.current && straight) {
              if (r.grab) r.grab = { x: r.grab.x, y: clamp(p.y, -70, 70) };
            } else if (hand.current) {
              const far = Math.hypot(p.x - hand.current.x, (p.y - hand.current.y) * 1.4) / (r.length * PULL);
              goal.current = 1 - smooth(clamp(far)) * 0.86;
              if (far >= 1) {
                hand.current = null;
                free();
              }
            } else if (straight && seen.current && e.pointerType === "mouse") {
              // A cursor going through it is a finger down the strings.
              const was = seen.current;
              const at = r.at(p.x);
              if (was.y < at !== p.y < at && p.at - was.at < 120) {
                const speed = clamp(((p.y - was.y) / Math.max(4, p.at - was.at)) * 900, -1200, 1200);
                r.pluck(p.x, speed);
                note(p.x, clamp(Math.abs(speed) / 1000, 0.12, 0.7));
              }
            }
            seen.current = p;
          }}
          onPointerUp={up}
          onPointerCancel={up}
          onKeyDown={(e) => {
            if ((e.key !== "Enter" && e.key !== " ") || !rope.current) return;
            e.preventDefault();
            if (!straight) return free();
            const x = rope.current.length * (0.15 + Math.random() * 0.7);
            rope.current.pluck(x, 1000);
            note(x, 0.6);
          }}
        />
        <p className={craft.hint} aria-hidden="true">
          {straight ? "Now play it" : state === "pulling" ? "Keep going" : "Pull it straight"}
        </p>
      </article>
    </Piece>
  );
}
