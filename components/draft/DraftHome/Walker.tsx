"use client";

import { useEffect, useRef, type RefObject } from "react";
import { afterArrival } from "./arrival";
import Designer, { inks, LoosePen, puppet } from "./Designer";
import { Performer, type Act } from "./perform";
import { studio, type Studio } from "./studio";
import { Tightrope } from "./tightrope";
import styles from "./Footer.module.css";

/** The scene's height in design pixels, and how far down it the line is. */
const H = 354;
const LINE = 294;
/** The line goes past both edges of the page by this much. */
const PAST = 24;

/** What the sculpted one is filmed in, in design pixels: either side of him, and
    above and below the line. */
const SIDE = 262;
const ABOVE = 460;
const BELOW = 120;

/** What he gets up to, in the order he gets up to it. `stroll` is a walk. */
const WHIMS: readonly (Act | "stroll")[] = ["wave", "glasses", "stroll", "twirl", "stretch", "glasses", "stroll", "wave", "twirl"];
const TRICKS: readonly Act[] = ["flip", "twirl", "flip", "wave"];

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
 *
 * And when nothing is happening to him, he finds something to do. He comes over
 * to where you are, waves, fixes his glasses, spins the pen, sits down if you
 * leave him long enough; and a click gets you a somersault.
 */
export default function Walker({ cues }: { cues: RefObject<Cues> }) {
  const root = useRef<SVGSVGElement>(null);
  const booth = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const svg = root.current;
    const host = booth.current;
    if (!svg || !host) return;
    const find = <T extends Element>(name: string) => svg.querySelector<T>(`[data-w="${name}"]`)!;
    const line = find<SVGPathElement>("line");
    const hit = find<SVGPathElement>("hit");
    const him = find<SVGGElement>("him");
    const pen = find<SVGGElement>("pen");
    const strike = puppet(him);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ---- the sculpted one. Undefined until we know; null if it is to be the
       drawing. Nobody comes down until that is settled. */
    const him3 = new Performer();
    let real: Studio | null | undefined;
    let over = false;
    const enlist = () => {
      if (real !== undefined || asked) return;
      asked = true;
      void studio(host).then((s) => {
        if (over) return s?.end();
        real = s;
        if (s) him.dataset.real = "";
        if (calm) paint(1);
      });
    };
    let asked = false;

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

    /** The picture of him goes where he goes, a whole number of pixels at a
        time, and he is drawn in it wherever is left over. */
    const film = (s: Studio, dt: number) => {
      const shown = rope.phase !== "gone" || rope.pen.state === "dropped";
      s.canvas.style.display = shown ? "" : "none";
      if (!shown) return;
      const res = Math.min(devicePixelRatio, 2);
      const { x: along, turn } = rope.tumble;
      const x = rope.x + along - PAST;
      const y = rope.phase === "on" ? 0 : rope.body;
      const { pen: p } = rope;
      // Tall enough to see it coming.
      const above = p.state === "coming" ? Math.ceil(svg.getBoundingClientRect().top / unit + LINE + 40) : ABOVE;
      const up = Math.max(ABOVE, above);
      s.size(Math.round(SIDE * 2 * unit * res), Math.round((up + BELOW) * unit * res));
      const left = Math.round((x - SIDE) * unit);
      const top = Math.round((LINE + y - up) * unit);
      const { style } = s.canvas;
      style.width = `${s.canvas.width / res}px`;
      style.height = `${s.canvas.height / res}px`;
      style.transform = `translate(${left}px, ${top}px)`;
      const a = (p.angle * Math.PI) / 180;
      const { size } = rope;
      him3.play(rope.pose(dt), dt, {
        size,
        spin: (turn * Math.PI) / 180,
        loose: p.state === "coming" || p.state === "dropped"
          ? {
              at: [size * (p.x + 112 * Math.cos(a)) - along, y - size * (p.y + 112 * Math.sin(a)), 30],
              angle: p.angle,
              length: 224,
            }
          : null,
      });
      s.draw({
        bones: him3.bones, mouth: him3.mouth, pen: him3.pen,
        dark: document.documentElement.dataset.theme === "dark" ? 1 : 0,
        scale: unit * res, x: (x * unit - left) * res, y: ((LINE + y) * unit - top) * res,
        eye: [0, 150], middle: [0, 130 - (rope.phase === "on" ? rope.body : 0)],
      });
    };

    // ---- what he feels like
    let idle = 0;
    let bored = 0;
    let whim = 0;
    let trick = 0;
    let bothered = 0;
    let sitting = false;
    let beside = 0;
    let stir = 0;
    /** After a somersault: he meant to do that. */
    let proud = 0;
    /** What has caught his eye, when nothing in particular has. */
    let glance: readonly [number, number] = [0, 0];
    let glanced = 0;
    /** The part of the line he has the run of, clear of where it knots. */
    const within = (x: number) => clamp(x, rope.length * (small ? 0.3 : 0.38), rope.length * (small ? 0.72 : cues.current.open ? 0.54 : 0.88));
    const visit = (x: number) => {
      sitting = false;
      rope.walk(within(x));
    };
    const mind = (dt: number, busy: boolean, now: number) => {
      const up = rope.phase === "on" && rope.pen.state === "held";
      bothered = Math.max(0, bothered - dt * 1.4);
      proud = Math.max(0, proud - dt);
      if (now > glanced) {
        const n = Math.random();
        glance = n < 0.45 ? [0, 0] : n < 0.8 ? [Math.random() * 1.7 - 0.85, Math.random() * 0.5 - 0.1] : [Math.random() * 0.6 - 0.3, -0.85];
        glanced = now + 900 + Math.random() * 1700;
      }
      if (!up || (rope.worry > 0.55 && him3.act !== "flip")) {
        him3.act = null;
        sitting = false;
        rope.walk(null);
        idle = Math.min(idle, up ? 1 : 1.9);
        if (!up) him3.sat = 0;
      }
      const ease = Math.min(1, dt / 0.16);
      him3.sat += ((sitting && up ? 1 : 0) - him3.sat) * ease;
      if (him3.sat < 0.002) him3.sat = 0;
      him3.wonder += ((busy && up && !sitting ? 1 : 0) - him3.wonder) * ease;
      if (him3.wonder < 0.002) him3.wonder = 0;
      rope.steady = him3.act || proud ? 1 : Math.max(him3.sat * 0.9, him3.wonder * 0.4);
      if (!up || rope.worry > 0.4) return;
      if (busy) {
        sitting = false;
        idle = 1;
        return;
      }
      // Out from behind the conversation.
      if (!small && cues.current.open && rope.x > rope.length * 0.56 && !him3.act && !rope.walking) visit(0.54 * rope.length);
      // Somebody is over there. Go and see.
      if (seen && seen.y > -330 * rope.size && seen.y < 60 && Math.abs(seen.x - rope.x) > 170) {
        beside += dt;
        if (beside > 0.3 && !him3.act) {
          const x = seen.x - Math.sign(seen.x - rope.x) * 105;
          if (Math.abs(within(x) - rope.x) > 30) visit(x);
        }
      } else beside = 0;
      if (seen && now - seen.at < 200) stir = now;
      if (him3.act || rope.walking || Math.abs(rope.vx) > 8) {
        idle = 0;
        return;
      }
      idle += dt;
      if (sitting) {
        // Up again if you come back, or if he has had enough of it.
        if ((now - stir < 200 && idle > 1.5) || idle > 14) {
          sitting = false;
          idle = 0;
          bored = 0;
        }
        return;
      }
      if (idle < (whim ? 2.3 : 0.8)) return;
      idle = 0;
      bored++;
      if (bored > 4 && now - stir > 9000) {
        sitting = true;
        return;
      }
      const next = WHIMS[whim++ % WHIMS.length];
      if (next === "stroll") {
        const far = small ? 90 : 210;
        const mid = rope.length / 2;
        visit(rope.x + (rope.x > mid ? -far : far));
      } else him3.do(next);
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
        const pose = rope.pose(dt);
        if (!real) strike(pose);
        const { x, turn } = rope.tumble;
        const at = rope.phase === "on" ? 0 : rope.body;
        him.setAttribute(
          "transform",
          `translate(${(rope.x + x).toFixed(1)} ${at.toFixed(1)}) scale(${rope.size})${turn ? ` rotate(${turn.toFixed(1)} 0 -120)` : ""}`,
        );
      }
      const loose = rope.pen.state === "coming" || rope.pen.state === "dropped";
      if (real) film(real, dt);
      pen.style.display = loose && !real ? "" : "none";
      if (loose && !real) {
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
      if (straight && rope.phase === "gone" && real !== undefined) {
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
            : real
              ? rope.vx * rope.vx > 400
                ? [Math.sign(rope.vx) * 0.3, 0.25]
                : glance
              : null;
      if (real) mind(dt, busy, now);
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
      } else {
        rope.pluck(p.x, 1300);
        if (real && Math.abs(p.x - rope.x) > 70) visit(p.x);
      }
    };
    const up = () => {
      rope.grab = null;
    };
    /* Ask nicely and he does something. Keep at it and he goes over. */
    const poke = (e: PointerEvent) => {
      bothered++;
      if (real && rope.phase === "on" && rope.pen.state === "held" && bothered < 2.2 && rope.worry < 0.5) {
        if (him3.act === "flip") return;
        sitting = false;
        rope.walk(null);
        const next = TRICKS[trick++ % TRICKS.length];
        him3.do(next);
        if (next === "flip") {
          proud = 1.9;
          rope.steady = 1;
          rope.hop(660);
        }
        return;
      }
      him3.act = null;
      proud = 0;
      rope.steady = 0;
      rope.poke(place(e).x < rope.x ? 1 : -1);
    };

    let scrolled = scrollY;
    const scroll = () => {
      const by = scrollY - scrolled;
      scrolled = scrollY;
      rope.shake(clamp((-by / unit) * 1.4, -55, 55));
    };

    /* Fetched when he is a couple of screens away, and not before. */
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        near.disconnect();
        if ("requestIdleCallback" in window) requestIdleCallback(enlist, { timeout: 600 });
        else enlist();
      },
      { rootMargin: "200% 0px" },
    );
    near.observe(svg);
    const leave = () => {
      over = true;
      near.disconnect();
      real?.end();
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
      const theme = new MutationObserver(() => paint(0));
      theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
      return () => {
        leave();
        theme.disconnect();
        removeEventListener("resize", again);
      };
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
      leave();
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
    <div className={styles.scene} aria-hidden="true">
      <svg ref={root} className={`${styles.set} ${inks}`} viewBox={`0 0 1440 ${H}`}>
        <g transform={`translate(${-PAST} ${LINE})`}>
          <path data-w="line" className={styles.rope} d="M0 0H1488" />
          <path data-w="hit" className={styles.pluck} d="M0 0H1488" />
          <g data-w="him" className={styles.walker} style={{ display: "none" }}>
            <Designer />
            <rect x={-50} y={-292} width={100} height={292} />
          </g>
          <g data-w="pen" style={{ display: "none" }}><LoosePen length={224} /></g>
        </g>
      </svg>
      <div ref={booth} className={styles.booth} />
    </div>
  );
}
