"use client";

import { useEffect, useRef, type RefObject } from "react";
import { afterArrival } from "./arrival";
import Designer, { inks, LoosePen, puppet } from "./Designer";
import { Tightrope } from "./tightrope";
import styles from "./Footer.module.css";

/** The scene's height in design pixels, and how far down it the line is. */
const H = 354;
const LINE = 294;
/** The line goes past both edges of the page by this much. */
const PAST = 24;

/** What goes on in the chat, as far as somebody on the line is concerned. */
export type Cues = { busy: boolean; open: boolean; keys: number };

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/**
 * Where he went.
 *
 * He dropped behind the first case study at the start of the visit, and this is
 * where he comes out. The line across the foot of the page is in a knot until
 * the scroll has pulled it straight; then he lands on it, and has to stay up.
 *
 * Everything that happens to the line happens to him: the page moving, a cursor
 * going through it, somebody pulling on it, every key pressed in the chat, and
 * the knot it goes into over a question. See tightrope.ts for how he copes.
 */
export default function Walker({ cues }: { cues: RefObject<Cues> }) {
  const root = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = root.current;
    if (!svg) return;
    const find = <T extends Element>(name: string) => svg.querySelector<T>(`[data-w="${name}"]`)!;
    const line = find<SVGPathElement>("line");
    const hit = find<SVGPathElement>("hit");
    const him = find<SVGGElement>("him");
    const pen = find<SVGGElement>("pen");
    const strike = puppet(him);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

    let unit = 1;
    let width = 0;
    let small = false;
    let rope!: Tightrope;
    let straight = false;
    let ready = false;

    const build = () => {
      const box = svg.getBoundingClientRect();
      unit = box.height / H;
      const w = Math.round(box.width / unit);
      if (w === width || !box.height) return false;
      width = w;
      small = w < 800;
      svg.setAttribute("viewBox", `0 0 ${w} ${H}`);
      const was = rope?.phase;
      rope = new Tightrope(w + PAST * 2, w / 2 + PAST, small ? 0.86 : 0.96, small ? 14 : 24);
      if (calm || was === "on" || was === "lost") {
        rope.settle();
        straight = true;
      }
      return true;
    };

    let k = -1;
    let kV = 0;
    let knotted = 0;
    let tug = 0;
    let away = 0;
    let seen: { x: number; y: number; at: number } | null = null;
    let wasBusy = false;
    let typed = 0;

    /** How much of the knot the scroll has left in it. He is not coming until
        it is all out, and once he is there it stays out. */
    const left = () => {
      if (straight) return 0;
      const box = svg.getBoundingClientRect();
      const most = document.documentElement.scrollHeight - (box.top + scrollY);
      const from = Math.min(box.height * 0.45, most * 0.3);
      const to = Math.min(most * 0.94, innerHeight * 0.8);
      const pull = clamp((innerHeight - box.top - from) / (to - from), 0, 1);
      return 1 - pull * pull * (3 - 2 * pull);
    };

    const paint = (dt: number) => {
      const opening = !straight || (k > 0.004 && !knotted);
      const d = opening
        ? rope.path(Math.max(0, k), 0.5, small ? 62 : 150)
        : rope.path(Math.max(0, k), small ? 0.2 : 0.24, small ? 24 : 46, knotted);
      line.setAttribute("d", d);
      if (k < 0.004) hit.setAttribute("d", d);
      const on = rope.phase !== "gone";
      him.style.display = on ? "" : "none";
      if (on) {
        strike(rope.pose(dt));
        const { x, turn } = rope.tumble;
        const at = rope.phase === "on" ? 0 : rope.body;
        him.setAttribute(
          "transform",
          `translate(${(rope.x + x).toFixed(1)} ${at.toFixed(1)}) scale(${rope.size})${turn ? ` rotate(${turn.toFixed(1)} 0 -120)` : ""}`,
        );
      }
      const loose = rope.pen.state === "coming" || rope.pen.state === "dropped";
      pen.style.display = loose ? "" : "none";
      if (loose) {
        const { x, y, angle } = rope.pen;
        pen.setAttribute(
          "transform",
          `translate(${rope.x.toFixed(1)} 0) scale(${rope.size}) translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)}) translate(112 0)`,
        );
      }
    };

    let frame = 0;
    let before = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, before ? (now - before) / 1000 : 1 / 60);
      before = now;
      const { busy, open, keys } = cues.current;
      if (keys !== typed) {
        typed = keys;
        rope.pluck(rope.length * 0.72, -760);
      }

      // ---- the knot
      const goal = Math.max(left(), straight && busy ? 0.85 : 0);
      if (k < 0) k = goal;
      kV += ((goal - k) * 120 - kV * 17) * dt;
      k += kV * dt;
      if (busy) {
        knotted += dt * 1.1;
        if (now > tug) {
          tug = now + 420 + 500 * Math.random();
          rope.pluck(rope.length * 0.36, (Math.random() > 0.5 ? 1 : -1) * 1050);
        }
      }
      if (busy !== wasBusy) {
        wasBusy = busy;
        rope.pluck(rope.length * 0.36, busy ? -1400 : 1400);
      }

      // ---- him
      if (!straight && ready && goal < 0.01 && k < 0.02) {
        straight = true;
        away = 0.35;
      }
      if (straight && rope.phase === "gone") {
        away -= dt;
        if (away <= 0) {
          const y = svg.getBoundingClientRect().top / unit + LINE;
          rope.drop(clamp(y + 40, 380, 1400), Math.max(200, innerHeight / unit - y) + 330 * rope.size);
          away = 1.1;
        }
      }
      if (seen && now - seen.at > 2600) seen = null;
      rope.watch = busy
        ? [-0.95, 0.5]
        : open
          ? [0.8, 0.9]
          : seen
            ? [
                clamp((seen.x - rope.x) / 260, -1, 1),
                clamp((seen.y + 215 * rope.size) / 220, -1, 1),
              ]
            : null;
      rope.step(dt);
      paint(dt);
      frame = requestAnimationFrame(tick);
    };

    /** Where a pointer is, on the line's own terms. */
    const place = (e: PointerEvent) => {
      const box = svg.getBoundingClientRect();
      return { x: (e.clientX - box.left) / unit + PAST, y: (e.clientY - box.top) / unit - LINE, at: performance.now() };
    };
    /* A mouse going through the line catches it on the way. */
    const move = (e: PointerEvent) => {
      const p = place(e);
      if (rope.grab) {
        rope.grab = { x: rope.grab.x, y: clamp(p.y, -120, 90) };
      } else if (seen && e.pointerType === "mouse") {
        const h = rope.at(p.x);
        const speed = ((p.y - seen.y) / Math.max(4, p.at - seen.at)) * 1000;
        if (seen.y < h !== p.y < h && p.at - seen.at < 120) rope.pluck(p.x, clamp(speed * 0.7, -1300, 1300));
      }
      if (e.pointerType === "mouse") seen = p;
    };
    const down = (e: PointerEvent) => {
      if (k > 0.05) return;
      const p = place(e);
      if (e.pointerType === "mouse") {
        hit.setPointerCapture(e.pointerId);
        rope.grab = { x: p.x, y: clamp(p.y, -120, 90) };
        e.preventDefault();
      } else rope.pluck(p.x, 1300);
    };
    const up = () => {
      rope.grab = null;
    };
    const poke = (e: PointerEvent) => rope.poke(place(e).x < rope.x ? 1 : -1);

    let scrolled = scrollY;
    const scroll = () => {
      const by = scrollY - scrolled;
      scrolled = scrollY;
      rope.shake(clamp((-by / unit) * 1.4, -55, 55));
    };

    build();
    k = left();
    paint(1);
    if (calm) {
      k = 0;
      paint(1);
      const again = () => {
        if (build()) paint(1);
      };
      addEventListener("resize", again);
      return () => removeEventListener("resize", again);
    }

    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      before = 0;
      rope.grab = null;
      removeEventListener("scroll", scroll);
      removeEventListener("pointermove", move);
    };
    /* Nothing runs unless some of it can be seen. */
    const watch = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return stop();
      if (frame) return;
      scrolled = scrollY;
      addEventListener("scroll", scroll, { passive: true });
      addEventListener("pointermove", move, { passive: true });
      frame = requestAnimationFrame(tick);
    });
    watch.observe(svg);
    const off = afterArrival(() => {
      ready = true;
    });
    addEventListener("resize", build);
    hit.addEventListener("pointerdown", down);
    hit.addEventListener("pointerup", up);
    hit.addEventListener("pointercancel", up);
    him.addEventListener("pointerdown", poke);
    return () => {
      off();
      stop();
      watch.disconnect();
      removeEventListener("resize", build);
      hit.removeEventListener("pointerdown", down);
      hit.removeEventListener("pointerup", up);
      hit.removeEventListener("pointercancel", up);
      him.removeEventListener("pointerdown", poke);
    };
  }, [cues]);

  return (
    <svg ref={root} className={`${styles.scene} ${inks}`} viewBox={`0 0 1440 ${H}`} aria-hidden="true">
      <g transform={`translate(${-PAST} ${LINE})`}>
        <path data-w="line" className={styles.rope} d="M0 0H1488" />
        <path data-w="hit" className={styles.pluck} d="M0 0H1488" />
        <g data-w="him" className={styles.walker} style={{ display: "none" }}><Designer /></g>
        <g data-w="pen" style={{ display: "none" }}><LoosePen length={224} /></g>
      </g>
    </svg>
  );
}
