"use client";

import { useEffect, useRef, useState } from "react";
import { did, thing } from "@/components/chat/visit";
import Designer, { inks } from "@/components/draft/DraftHome/Designer";
import type { Act, Performer as Actor } from "@/components/draft/DraftHome/perform";
import { REST, type Pose } from "@/components/draft/DraftHome/pose";
import type { Studio } from "@/components/draft/DraftHome/studio";
import look from "@/components/site/look.module.css";
import { prefersQuiet } from "@/lib/sound";
import { useVisible } from "@/lib/visible";
import craft from "../Craft.module.css";
import Piece from "../Piece";
import { clamp, everyFrame, mix, smooth, Spring } from "../spring";
import styles from "./Me.module.css";

/** What a tap gets, in order, and what he does if nobody taps. */
const TRICKS: readonly Act[] = ["flip", "wave", "stretch", "glasses"];
const WHIMS: readonly Act[] = ["wave", "glasses", "stretch", "glasses"];
const FLIP = 0.86;
const TALL = 282;
/** How big he is in the card, with room over him to turn a flip in. */
const SIZE = 0.94;

/** On his feet, with the pen across him. */
const STAND: Pose = {
  ...REST,
  pole: { at: [0, -104], angle: 0 },
  feet: [[14, -12], [-14, -12]],
  tilt: [0, 0],
};

/**
 * The designer, on a turntable. Turn him, tap him; and the button takes the
 * surface off him, from the head down, to what he is made of.
 *
 * The drawing of him holds the place until the sculpture has arrived, and keeps
 * it if it cannot be drawn here.
 */
export default function Me() {
  const card = useRef<HTMLElement>(null);
  const booth = useRef<HTMLDivElement>(null);
  const [there, setThere] = useState(false);
  const [bare, setBare] = useState(false);
  const [used, setUsed] = useState(false);
  const near = useVisible(card, "400px");
  const visible = useVisible(card, "0px");
  const set = useRef<{ studio: Studio; actor: Actor } | null>(null);
  const round = useRef({ at: 0, v: 0 });
  const hand = useRef<{ x: number; y: number; at: number; far: number } | null>(null);
  const eyes = useRef<readonly [number, number] | null>(null);
  const trick = useRef(0);
  const stripped = useRef(new Spring(0, 26, 10.5));
  const wants = useRef(false);

  useEffect(() => {
    if (!near || set.current || !booth.current) return;
    const host = booth.current;
    let off = false;
    void Promise.all([import("@/components/draft/DraftHome/studio"), import("@/components/draft/DraftHome/perform")]).then(
      async ([{ studio }, { Performer }]) => {
        if (off || set.current) return;
        const s = await studio(host);
        if (!s) return;
        if (off || set.current) return s.end();
        set.current = { studio: s, actor: new Performer() };
        setThere(true);
      },
    );
    return () => {
      off = true;
    };
  }, [near]);

  useEffect(
    () => () => {
      set.current?.studio.end();
      set.current = null;
    },
    [],
  );

  useEffect(() => {
    const box = card.current;
    const on = set.current;
    if (!there || !visible || !box || !on) return;
    const { studio, actor } = on;
    const calm = prefersQuiet();
    let idle = 0;
    let whim = 0;
    let time = 0;
    let blink = 2;
    let look_: [number, number] = [0, 0];
    return everyFrame((dt) => {
      time += dt;
      // ---- where he is turned to
      const r = round.current;
      if (!hand.current) {
        const home = Math.round(r.at / (Math.PI * 2)) * Math.PI * 2;
        // Thrown, he goes round; slow enough, he comes back to face you.
        const pull = Math.abs(r.v) < 4 ? 1 : 0.06;
        r.v += ((home - r.at) * 26 * pull - r.v * (pull < 1 ? 1.5 : 7)) * dt;
        r.at += r.v * dt;
      }
      // ---- what he feels like
      idle += dt;
      if (actor.act || hand.current) idle = 0;
      if (!calm && idle > (whim ? 4.2 : 1.2)) {
        idle = 0;
        actor.do(WHIMS[whim++ % WHIMS.length]);
      }
      const at = eyes.current ?? [Math.sin(time * 0.7) * 0.3, Math.sin(time * 0.43) * 0.12];
      const ease = Math.min(1, dt / 0.11);
      look_ = [mix(look_[0], at[0], ease), mix(look_[1], at[1], ease)];
      if (time > blink + 0.16) blink = time + 2 + 2.6 * Math.random();
      const t = actor.act === "flip" ? actor.since / FLIP : 0;
      const up = t > 0 && t < 1 ? 4 * 62 * t * (1 - t) : 0;
      actor.play(
        {
          ...STAND,
          look: look_,
          turn: look_[0] * 0.8,
          nod: look_[1],
          blink: clamp(1 - Math.abs(time - blink - 0.08) / 0.08),
        },
        dt,
        { at: [0, up, 0], round: r.at },
      );
      // ---- and of him, a picture
      const res = Math.min(2, devicePixelRatio || 1);
      const w = box.clientWidth;
      const h = box.clientHeight;
      const u = Math.min(w / 279, h / 405);
      studio.size(Math.round(w * res), Math.round(h * res));
      const s = stripped.current;
      s.to(wants.current ? 1 : 0, dt);
      const level = clamp(s.at);
      studio.draw({
        bones: actor.bones,
        mouth: actor.mouth,
        pen: actor.pen,
        dark: 0,
        scale: SIZE * u * res,
        x: (w / 2) * res,
        y: (h - 70 * u) * res,
        eye: [0, 150],
        middle: [0, 130 + up],
        bare: level > 0.004 ? mix(TALL + 130, -30, smooth(level)) : undefined,
      });
      box.style.setProperty("--shade", String(1 - clamp(up / 80) * 0.6));
    });
  }, [there, visible]);

  const face = (e: React.PointerEvent) => {
    const box = card.current!.getBoundingClientRect();
    return [
      clamp((e.clientX - box.left - box.width / 2) / (box.width * 0.6), -1, 1),
      clamp((e.clientY - box.top - box.height * 0.3) / (box.height * 0.5), -1, 1),
    ] as const;
  };
  const poke = () => {
    set.current?.actor.do(TRICKS[trick.current++ % TRICKS.length]);
    setUsed(true);
    did("me-tricks");
  };
  const drop = () => {
    const h = hand.current;
    hand.current = null;
    if (h && h.far < 6) poke();
  };

  return (
    <Piece
      half
      name="Mini me"
      line="Sculpted in code. 29,943 points, 34 bones and no 3D library."
      action={
        <button
          type="button"
          disabled={!there}
          className={`${look.glass} ${craft.go}`}
          data-press=""
          aria-pressed={bare}
          onClick={() => {
            wants.current = !bare;
            setBare(!bare);
            if (!bare) did("me-points");
          }}
        >
          {bare ? "Put him back" : "See inside"}
        </button>
      }
    >
      <article ref={card} {...thing("mini-me")} className={`${craft.card} ${craft.me}`} data-bare={bare || undefined}>
        <span className={styles.floor} aria-hidden="true" />
        <div ref={booth} className={styles.booth} aria-hidden="true">
          {!there && (
            <svg viewBox="-139.5 -335 279 405" className={`${inks} ${styles.drawing}`}>
              <g transform={`scale(${SIZE})`}>
                <Designer />
              </g>
            </svg>
          )}
        </div>
        <button
          type="button"
          className={styles.hands}
          aria-label="Turn him round, or tap him for a trick"
          disabled={!there}
          onPointerDown={(e) => {
            if (e.button) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            hand.current = { x: e.clientX, y: e.clientY, at: e.timeStamp, far: 0 };
            round.current.v = 0;
          }}
          onPointerMove={(e) => {
            if (e.pointerType === "mouse") eyes.current = face(e);
            const h = hand.current;
            if (!h) return;
            const dx = e.clientX - h.x;
            h.far += Math.hypot(dx, e.clientY - h.y);
            if (h.far >= 6) {
              if (!used) {
                setUsed(true);
                did("me-spun");
              }
              const by = (dx / card.current!.clientWidth) * Math.PI * 1.7;
              round.current.at += by;
              round.current.v = mix(round.current.v, by / (Math.max(4, e.timeStamp - h.at) / 1000), 0.4);
            }
            h.x = e.clientX;
            h.y = e.clientY;
            h.at = e.timeStamp;
          }}
          onPointerLeave={() => {
            eyes.current = null;
          }}
          onPointerUp={drop}
          onPointerCancel={() => {
            hand.current = null;
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              round.current.v += e.key === "ArrowRight" ? 7 : -7;
            } else if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              poke();
            }
          }}
        />
        <p className={craft.hint} data-gone={used || !there || undefined} aria-hidden="true">Spin him</p>
      </article>
    </Piece>
  );
}
