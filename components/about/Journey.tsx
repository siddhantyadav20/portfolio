"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { did, done, showing } from "@/components/chat/visit";
import { clamp, everyFrame, mix, Spring } from "@/components/craft/spring";
import Designer, { inks } from "@/components/draft/DraftHome/Designer";
import type { Performer as Actor } from "@/components/draft/DraftHome/perform";
import type { Studio } from "@/components/draft/DraftHome/studio";
import look from "@/components/site/look.module.css";
import { prefersQuiet } from "@/lib/sound";
import { readTheme } from "@/lib/theme";
import { useVisible } from "@/lib/visible";
import { asked, dress, FILE, flatten, GEAR, gearBones, MANNER, STAGES, STOOD, wears, type Gear } from "./gear";
import { CHAPTERS } from "./story";
import styles from "./Journey.module.css";

const TAU = Math.PI * 2;
/** What the stage is drawn for, in his units: as wide as the house, as high as its top. */
const WIDE = 372;
const HIGH = 512;
/** From the bottom of it to what he stands on. */
const FLOOR = 44;

/**
 * How he got here. He stays where he is while the years go past, and turns round
 * between one and the next, and is dressed for it when he comes back.
 *
 * Where the page is says which chapter it is and what year; he gets there in his
 * own time. Without WebGL he is the drawing of him, and the words are the same.
 */
export default function Journey({ now }: { now: number }) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const booth = useRef<HTMLDivElement>(null);
  const tens = useRef<HTMLSpanElement>(null);
  const ones = useRef<HTMLSpanElement>(null);
  const [there, setThere] = useState(false);
  const near = useVisible(root, "900px");
  const visible = useVisible(stage, "0px");
  const set = useRef<{ studio: Studio; actor: Actor } | null>(null);
  const spun = useRef(0);
  const eyes = useRef<readonly [number, number] | null>(null);

  useEffect(() => {
    if (!near || set.current || !booth.current) return;
    const host = booth.current;
    let off = false;
    void Promise.all([import("@/components/draft/DraftHome/studio"), import("@/components/draft/DraftHome/perform")]).then(
      async ([{ studio }, { Performer }]) => {
        if (off || set.current) return;
        const s = await studio(host, FILE);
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

  // ---- the year, which is only ever where the page is
  useEffect(() => {
    const el = root.current;
    const box = stage.current;
    if (!el || !box || !visible) return;
    const parts = [...el.querySelectorAll<HTMLElement>("[data-chapter]")];
    const year = new Spring(CHAPTERS[0].from, 120, 22);
    let first = true;
    return everyFrame((dt) => {
      // One more can come after the page has gone.
      if (!ones.current || !tens.current) return;
      const line = readAt(box);
      const p = along(parts, line);
      const i = Math.floor(p);
      const goal = mix(CHAPTERS[i].from, CHAPTERS[i + 1]?.from ?? now, p - i);
      if (first) year.at = goal;
      first = false;
      if (!year.to(goal, dt) && ones.current.dataset.at === String(goal)) return;
      const y = Math.min(now, Math.max(CHAPTERS[0].from, year.at)) % 100;
      // The tens wait for the ones to go past nine.
      const o = y % 10;
      const t = Math.floor(y / 10) + Math.max(0, o - 9);
      tens.current.style.transform = `translateY(${-t * 10}%)`;
      ones.current.style.transform = `translateY(${(-o * 100) / 11}%)`;
      ones.current.dataset.at = String(year.at);
    });
  }, [visible, now]);

  // ---- and him
  useEffect(() => {
    const on = set.current;
    const box = stage.current;
    if (!there || !visible || !box || !on || !root.current) return;
    const { studio, actor } = on;
    const calm = prefersQuiet();
    const parts = [...root.current.querySelectorAll<HTMLElement>("[data-chapter]")];
    const out = gearBones();
    const much = Object.fromEntries(GEAR.map((g) => [g, new Spring(0, 210, 17)])) as Record<Gear, Spring>;
    const chapter = new Spring(0, 46, 11.5);
    const extra = new Spring(0, 40, 11);
    const seat = new Spring(0, 120, 20);
    let was = -1;
    let since = 0;
    let time = 0;
    let blink = 2;
    let gaze: [number, number] = [0, 0];
    return everyFrame((dt) => {
      time += dt;
      const goal = Math.round(along(parts, readAt(box)));
      if (was < 0) chapter.at = goal;
      if (calm) chapter.at = goal;
      else chapter.to(goal, dt);
      extra.to(calm ? 0 : spun.current, dt);
      const s = chapter.at + extra.at;
      const at = clamp(Math.round(chapter.at), 0, STAGES.length - 1);
      const name = STAGES[at];
      const m = MANNER[name];
      if (at !== was) {
        // First there, he is already dressed.
        if (was < 0 || calm) {
          for (const g of GEAR) much[g].at = wears(name, g) === undefined ? 0 : 1;
          seat.at = m.up;
          since = 9;
        } else since = 0;
        was = at;
        if (at + 1 > done("journey")) did("journey", at + 1);
      }
      since += dt;
      for (const g of GEAR) {
        const late = wears(name, g);
        const sp = much[g];
        if (late === undefined) sp.at = Math.max(0, sp.at - dt * 9);
        else if (since > late) sp.to(1, dt);
        if (late === undefined) sp.v = 0;
      }
      seat.to(m.up, dt);

      // Round once for each chapter, and off the ground while he is at it.
      const part = s - Math.floor(s);
      const up = calm ? 0 : 30 * Math.sin(Math.PI * part) ** 2;
      const look_ = eyes.current ?? [m.look[0] + Math.sin(time * 0.6) * 0.1, m.look[1] + Math.sin(time * 0.41) * 0.06];
      const ease = Math.min(1, dt / 0.13);
      gaze = [mix(gaze[0], look_[0], ease), mix(gaze[1], look_[1], ease)];
      if (time > blink + 0.16) blink = time + 2 + 2.6 * Math.random();
      actor.sat = m.sat ? 1 : 0;
      const round = (calm ? 0 : s) * TAU;
      actor.play(
        {
          ...STOOD,
          look: gaze,
          turn: gaze[0] * 0.8,
          nod: gaze[1],
          hip: m.hip,
          yaw: m.yaw,
          mouth: part > 0.15 && part < 0.85 ? "smile" : m.mouth,
          blink: clamp(1 - Math.abs(time - blink - 0.08) / 0.08),
        },
        dt,
        { at: [0, seat.at + up, 0], round, ask: asked(name, time) },
      );
      flatten(actor.bones, much.hat.at);
      dress(out, actor.bones, (g) => much[g].at, { round, time });

      const res = Math.min(2, devicePixelRatio || 1);
      const w = box.clientWidth;
      const h = box.clientHeight;
      const u = Math.min(w / WIDE, h / HIGH);
      // In the middle of a stage that is taller than he needs.
      const lift = (h - HIGH * u) / 2;
      studio.size(Math.round(w * res), Math.round(h * res));
      studio.draw({
        bones: actor.bones,
        gear: out,
        mouth: actor.mouth,
        pen: false,
        dark: readTheme() === "dark" ? 0.4 : 0,
        scale: u * res,
        x: (w / 2) * res,
        y: (h - lift - FLOOR * u) * res,
        eye: [0, 150],
        middle: [0, 150],
      });
      box.style.setProperty("--one", `${u}px`);
      box.style.setProperty("--up-by", `${lift}px`);
      box.style.setProperty("--shade", String(1 - clamp(up / 80) * 0.6));
    });
  }, [there, visible]);

  return (
    <section ref={root} className={styles.journey} aria-labelledby="journey">
      <h2 id="journey" className="srOnly">How I got here</h2>
      <div
        ref={stage}
        className={styles.stage}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          const r = e.currentTarget.getBoundingClientRect();
          eyes.current = [
            clamp((e.clientX - r.left - r.width / 2) / (r.width * 0.5), -1, 1),
            clamp((e.clientY - r.top - r.height * 0.45) / (r.height * 0.45), -1, 1),
          ];
        }}
        onPointerLeave={() => {
          eyes.current = null;
        }}
      >
        <p className={styles.year} aria-hidden="true">
          <span className={styles.still}>20</span>
          <span className={styles.reel}><span ref={tens}>{DIGITS.slice(0, 10)}</span></span>
          <span className={styles.reel}><span ref={ones}>{DIGITS}</span></span>
        </p>
        <span className={styles.floor} aria-hidden="true" />
        <div ref={booth} className={styles.booth} aria-hidden="true">
          {!there && (
            <svg viewBox={`${-WIDE / 2} ${FLOOR - HIGH} ${WIDE} ${HIGH}`} preserveAspectRatio="xMidYMid meet" className={inks}>
              <Designer />
            </svg>
          )}
        </div>
        <button
          type="button"
          className={styles.poke}
          aria-label="Spin him round"
          disabled={!there}
          onClick={() => {
            spun.current += 1;
          }}
        />
      </div>
      <ol className={styles.chapters}>
        {CHAPTERS.map(({ id, place, when, text, link }) => (
          <li key={id} className={styles.chapter} data-chapter="" {...showing(`chapter:${id}`)}>
            <div className={styles.card}>
              <p className={styles.when}>{when}</p>
              <h3 className={styles.place}>{place}</h3>
              <p className={styles.text}>{text}</p>
              {link && (
                <Link href={link.href} className={`${look.glass} ${styles.link}`} data-press="">{link.label}</Link>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

const DIGITS = Array.from({ length: 11 }, (_, i) => <span key={i}>{i % 10}</span>);

/** Where on the screen the reading is done: the middle, or of what he leaves of it. */
function readAt(stage: HTMLElement) {
  const r = stage.getBoundingClientRect();
  return r.width > innerWidth * 0.8 ? (Math.min(r.bottom, innerHeight) + innerHeight) / 2 : innerHeight / 2;
}

/** How far through the chapters that is: 0 in the middle of the first, 1 of the next. */
function along(parts: HTMLElement[], line: number) {
  const mids = parts.map((el) => {
    const r = el.getBoundingClientRect();
    return r.top + r.height / 2;
  });
  const last = mids.length - 1;
  if (line <= mids[0]) return 0;
  for (let i = 0; i < last; i++) if (line < mids[i + 1]) return i + (line - mids[i]) / (mids[i + 1] - mids[i]);
  return last + clamp((line - mids[last]) / (parts[last].offsetHeight * 0.34), 0, 0.999);
}
