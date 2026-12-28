"use client";

import { useEffect, useRef } from "react";
import { LOGO_BOX, LOGO_PARTS } from "@/content/logo";
import { lockPage } from "@/lib/pageLock";
import { arrive, BOOT, booting } from "./arrival";
import { CASES } from "./cases";
import Designer, { Fingers, inks, LoosePen, puppet } from "./Designer";
import { REST, type Pose } from "./pose";
import styles from "./Loader.module.css";

/* He stands at (150, 360) in a 480 by 360 box whose bottom is the card's top. */
const FEET = [150, 360] as const;

/** Beats, in ms at normal pace. */
const HELLO = 640;
const DRAW = 2450;
const HOP = 170;
const FILL = 460;
const ADMIRE = 700;
const FLY = 860;
/** From the logo landing to his smile going, and from there to the drop. */
const WAVE = 160;
const DREAD = 1020;
/** After the drop: running on nothing, his hands on the edge, his own pen coming
    back down, both hands gone, the end. */
const HANG = 360;
const GRAB = 1000;
const PEN = 1500;
const GONE = 1840;
/** Gravity, in units a second a second, halved. */
const G = 1030;

/** The lines the mark is built on: its box, and its two forty-fives. */
const FAR = 1500;
const { w: W, h: H } = LOGO_BOX;
const GUIDES = [
  [-FAR, H, FAR, H],
  [-FAR, 0, FAR, 0],
  [0, H / 2 - FAR, 0, H / 2 + FAR],
  [W, H / 2 - FAR, W, H / 2 + FAR],
  [53.2 - FAR, 101.06 - FAR, 53.2 + FAR, 101.06 + FAR],
  [53.2 - FAR, 101.1 + FAR, 53.2 + FAR, 101.1 - FAR],
] as const;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
const inOut = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);
const out = (t: number) => 1 - (1 - t) ** 3;
/** Where `t` is on the way from `a` to `b`, eased. */
const step = (t: number, a: number, b: number) => smooth(clamp((t - a) / (b - a)));

/** The first screen is on the page: type, and the picture on the card. */
function ready(): Promise<unknown> {
  const poster = new Image();
  poster.src = CASES[0].still;
  return Promise.allSettled([document.fonts.ready, poster.decode()]);
}

/**
 * How far along a path the pen is, given how far through its time.
 *
 * The pen tool goes from anchor to anchor: quick across the straight, settling
 * on the corner. Anchors that share a corner count as one stop.
 */
function pacing(len: number, nodes: readonly { at: number }[]) {
  const stops = [0];
  for (const n of nodes) if ((n.at - stops[stops.length - 1]) * len > 24 && (1 - n.at) * len > 14) stops.push(n.at);
  stops.push(1);
  const spent = [0];
  for (let i = 1; i < stops.length; i++) spent.push(spent[i - 1] + ((stops[i] - stops[i - 1]) * len) ** 0.62);
  const all = spent[spent.length - 1];
  return {
    cost: all,
    at(f: number) {
      const t = f * all;
      let i = 1;
      while (i < stops.length - 1 && t > spent[i]) i++;
      const u = clamp((t - spent[i - 1]) / (spent[i] - spent[i - 1]));
      return mix(stops[i - 1], stops[i], mix(u, smooth(u), 0.8));
    },
  };
}

/**
 * The opening, once, on a first visit.
 *
 * He draws the logo with the pen tool while the page loads behind him. When it
 * is loaded the logo flies to its place on the introduction card, and the line
 * he was standing on opens into the first case study. He waves it off. Then he
 * finds out what he is standing on.
 *
 * NOTHING IS CUT. One clock runs the whole thing, and every beat is a place on
 * it. If the page is already there the clock runs faster; if it is not, he
 * holds at the end of the drawing, tapping the pen, until it is. A click hurries
 * him. Nothing skips.
 */
export default function Loader() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || !booting()) return;
    const html = document.documentElement;
    html.setAttribute(BOOT, "on");
    scrollTo(0, 0);
    const unlock = lockPage();

    const find = <T extends Element>(name: string) => el.querySelector<T>(`[data-l="${name}"]`)!;
    const every = <T extends Element>(name: string) => [...el.querySelectorAll<T>(`[data-l="${name}"]`)];
    const above = find<HTMLElement>("above");
    const below = find<HTMLElement>("below");
    const edge = find<HTMLElement>("edge");
    const scene = find<HTMLElement>("scene");
    const him = find<SVGGElement>("him");
    const set = find<SVGSVGElement>("set");
    const logo = find<SVGSVGElement>("logo");
    const flying = find<SVGGElement>("flying");
    const pour = find<SVGRectElement>("pour");
    const strokes = every<SVGPathElement>("ink");
    const guides = every<SVGLineElement>("guide");
    const nodes = every<SVGGElement>("node").map((g) => ({
      part: Number(g.dataset.part),
      at: Number(g.dataset.at),
      handle: g.firstElementChild as SVGElement,
      anchor: g.lastElementChild as SVGElement,
    }));
    const hands = every<SVGGElement>("hand");
    const strike = puppet(him);
    const mark = document.querySelector<SVGSVGElement>("[data-draft-mark]");
    const card = document.querySelector<HTMLElement>("[data-stage]");
    const lead = document.querySelector<HTMLElement>("[data-draft-lead]");

    if (mark) mark.style.visibility = "hidden";
    if (lead) lead.style.opacity = "0";

    /* The logo and the puppet are two drawings; this is one in the other's
       units, so that the pen is on the line and not near it. */
    scene.style.transform = "";
    const close = new DOMMatrix(getComputedStyle(scene).transform);
    scene.style.transform = "none";
    const a = set.getBoundingClientRect();
    const b = logo.getBoundingClientRect();
    const unit = a.width / 480;
    const s = b.width / LOGO_BOX.w / unit;
    const ox = (b.left - a.left) / unit - FEET[0];
    const oy = (b.top - a.top) / unit - FEET[1];

    /* One span of the clock per path, with a hop between them. */
    const lens = strokes.map((p) => p.getTotalLength());
    const paces = LOGO_PARTS.map((part, i) => pacing(lens[i], part.nodes));
    const cost = paces.reduce((n, p) => n + p.cost, 0);
    let t0 = HELLO;
    const spans = paces.map((p) => {
      const span = { from: t0, to: t0 + (DRAW * p.cost) / cost };
      t0 = span.to + HOP;
      return span;
    });
    const drawn = t0 - HOP;
    const filled = drawn + FILL;
    const gate = filled + ADMIRE;
    const flown = gate + FLY;
    const froze = flown + WAVE;
    const drop = froze + DREAD;
    const end = drop + GONE;

    const point = (i: number, f: number) => {
      const q = strokes[i].getPointAtLength(f * lens[i]);
      return [ox + q.x * s, oy + q.y * s] as const;
    };
    const start = point(0, 0);

    let loaded = false;
    let hurried = false;
    void Promise.race([ready(), new Promise((r) => setTimeout(r, 8000))]).then(() => {
      loaded = true;
    });
    const hurry = () => {
      hurried = true;
    };
    addEventListener("pointerdown", hurry);

    let clock = 0;
    let pace = 1;
    let idle = 0;
    let held = 0;
    let before = performance.now();
    let frame = 0;
    let home: { x: number; y: number; k: number } | null = null;
    let grabbed = false;
    let struck = false;
    let tip: readonly [number, number] = REST.tip;
    let reach = 0;
    let away = 0;
    let look: readonly [number, number] = [0, 0];

    const bump = (deep: number, ms: number) =>
      card?.animate(
        { transform: ["none", `translateY(${deep}px)`, `translateY(${-deep * 0.25}px)`, "none"] },
        { duration: ms, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" },
      );

    const tick = (now: number) => {
      const dt = Math.min(50, now - before);
      before = now;
      /* Faster when there is nothing to wait for. The drawing carries the
         extra; the fall is always at the speed things fall. */
      const target = clock > drop ? 1 : (loaded && clock < gate ? 1.35 : 1) * (hurried ? 1.7 : 1);
      pace += (target - pace) * Math.min(1, dt / 200);
      clock += dt * pace;
      if (clock > gate && !loaded) {
        clock = gate;
        held += dt;
      }
      idle += dt;
      const near = (ms: number) => Math.min(1, dt / ms);

      // ---- the drawing
      let goal: readonly [number, number] = start;
      let inking = false;
      spans.forEach((span, i) => {
        const f = clamp((clock - span.from) / (span.to - span.from));
        const e = paces[i].at(f);
        strokes[i].style.strokeDasharray = `${e * lens[i]} 9999`;
        if (clock < span.from) return;
        inking = f < 1;
        goal = point(i, e);
        const next = spans[i + 1];
        if (f >= 1 && next && clock < next.from) {
          const h = smooth((clock - span.to) / HOP);
          const p1 = point(i + 1, 0);
          goal = [mix(goal[0], p1[0], h), mix(goal[1], p1[1], h) - Math.sin(h * Math.PI) * 16];
        }
        for (const n of nodes) {
          if (n.part !== i) continue;
          // Each anchor is put down, then pulled into its curve, then let go of.
          const since = f > 0 ? (e - n.at) * lens[i] : -1;
          const down = since >= 0 ? 1 : 0;
          const settle = 1 - clamp((clock - drawn) / (FILL * 0.6));
          n.anchor.style.opacity = `${down * settle}`;
          n.anchor.setAttribute("transform", `scale(${mix(2.6, 1, out(clamp(since / 14)))})`);
          n.handle.style.opacity = `${down * (1 - clamp((since - 26) / 46))}`;
          n.handle.setAttribute("transform", `scale(${mix(0.2, 1, out(clamp(since / 18)))})`);
        }
      });
      const wash = clamp((clock - drawn) / FILL);
      pour.setAttribute("x", `${mix(-250, 0, inOut(wash))}`);
      for (const p of strokes) p.style.opacity = `${1 - smooth(wash)}`;
      guides.forEach((g, i) => {
        const on = inOut(clamp((clock - 120 - i * 70) / 620));
        const off = smooth(clamp((clock - drawn - 60 - i * 40) / 420));
        const d = on * (1 - off);
        g.style.strokeDasharray = `0 ${(1 - d) / 2} ${d} 1`;
        g.style.opacity = d > 0.001 ? "" : "0";
      });

      // Close in while he works; back to where the page is, to see it whole.
      const back = inOut(clamp((clock - filled - 60) / (ADMIRE - 60)));
      scene.style.transform =
        back < 1 ? `translateY(${close.f * (1 - back)}px) scale(${mix(close.a, 1, back)})` : "none";

      /* The ground under him is how much has loaded. It cannot get to the end
         before the page does. */
      edge.style.transform = `scaleX(${smooth(clamp(clock / gate)) * (loaded ? 1 : 0.9)})`;

      // ---- him
      const pose: Pose = { ...REST };
      const breath = Math.sin(idle / 520);
      const done = step(clock, drawn, drawn + 460);
      if (clock >= drawn) {
        const tap = held ? Math.max(0, Math.sin(held / 150)) * 7 : 0;
        goal = [mix(goal[0], REST.tip[0], done), mix(goal[1], REST.tip[1] - tap, done)];
      }
      if (clock < HELLO) {
        const up = step(clock, HELLO * 0.45, HELLO);
        tip = [mix(REST.tip[0], start[0], up), mix(REST.tip[1], start[1], up) - Math.sin(up * Math.PI) * 14];
      } else {
        const k = inking ? 1 : near(50);
        tip = [mix(tip[0], goal[0], k), mix(tip[1], goal[1], k)];
      }
      pose.tip = tip;
      reach = mix(reach, clamp((tip[0] - 110) / 155), near(150));
      // Too close to draw comfortably: he leans away from it.
      away = mix(away, clamp((112 - tip[0]) / 45) * (1 - done) * step(clock, HELLO * 0.45, HELLO), near(150));
      pose.lean = mix(-2, 13, reach) - away * 7 + breath * 0.5;
      pose.hip = [reach * 26 - away * 13, reach * 5 + away * 2 + breath * 0.4];
      pose.step = smooth(clamp((reach - 0.35) / 0.4));

      // His eyes are on the point of the pen, and his face goes after them.
      let gaze: readonly [number, number] = [clamp((tip[0] - 30) / 110), Math.max(-1, Math.min(1, (tip[1] + 190) / 80))];
      if (clock < HELLO * 0.45) gaze = [0, 0];
      if (clock > filled + ADMIRE * 0.45) gaze = [0, 0];
      pose.mouth = clock > HELLO * 0.8 && clock < drawn + 120 ? "work" : "smile";
      if (clock > drawn && clock < filled + ADMIRE * 0.45) gaze = [1, -0.25];
      if (clock > gate) gaze = [mix(1, -0.9, step(clock, gate, flown)), -1];

      // ---- the logo goes home, and the ground turns into the page
      if (clock > gate) {
        if (!home && mark) {
          const m = mark.getBoundingClientRect();
          home = { x: m.left - b.left, y: m.top - b.top, k: m.width / b.width };
        }
        const f = clamp((clock - gate) / FLY);
        if (home) {
          const wind = Math.sin(clamp(f / 0.22) * Math.PI) * 0.06;
          const e = inOut(clamp((f - 0.1) / 0.9));
          const k = mix(1, home.k, e) + wind;
          const x = home.x * e - (wind * b.width) / 2;
          const y = home.y * e - Math.sin(e * Math.PI) * 26 * unit - (wind * b.height) / 2;
          logo.style.transform = `translate(${x}px, ${y}px) scale(${k})`;
        }
        above.style.opacity = `${1 - step(f, 0.3, 0.85)}`;
        below.style.clipPath = `inset(${inOut(clamp((f - 0.08) / 0.92)) * 100}% 0 0 0)`;
        edge.style.opacity = `${1 - step(f, 0.05, 0.4)}`;
        if (f >= 1 && mark && mark.style.visibility) {
          mark.style.visibility = "";
          logo.style.visibility = "hidden";
          mark.animate(
            { transform: ["scale(1.18)", "scale(0.96)", "none"] },
            { duration: 360, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" },
          );
        }
        // Off you go.
        pose.raise = step(clock, gate + 60, gate + 420);
        pose.wave = Math.sin((Math.min(clock, froze) - gate) / 95) * 15 * pose.raise;
        pose.head = -4 * pose.raise;
      }

      // ---- it is quiet. He looks down. He looks at you.
      const quiet = clock - froze;
      if (quiet > 0) {
        gaze = quiet < 130 ? look : [0, 1];
        pose.mouth = quiet > 230 ? "oh" : "smile";
        pose.head = mix(pose.head, 6, step(quiet, 200, 420));
        // He draws himself up, as if that would help.
        pose.hip = [pose.hip[0], pose.hip[1] - 1.5 * step(quiet, 640, 760)];
        if (quiet > 640) {
          gaze = [0, 0];
          pose.wide = step(quiet, 640, 760);
        }
        // One hand is still up from the wave.
        pose.wave = mix(pose.wave, 0, step(quiet, 200, 420));
      }
      const eyes = near(quiet > 0 ? 45 : 90);
      look = [mix(look[0], gaze[0], eyes), mix(look[1], gaze[1], eyes)];
      pose.look = look;
      pose.turn = look[0] * 0.85;
      pose.nod = look[1] * (quiet > 0 ? 1.7 : 0.6);
      const shut = (at: number) => Math.max(0, 1 - Math.abs(clock - at) / 75);
      pose.blink = Math.max(shut(230), shut(drawn + 60), shut(filled + ADMIRE * 0.45), shut(froze + 880));

      // ---- and falls
      const air = clock - drop;
      let y = 0;
      let pull = 0;
      if (air > 0) {
        const panic = step(air, 0, 110);
        const down = Math.max(0, air - HANG) / 1000;
        pose.flail = panic;
        pose.time = air / 1000;
        pose.mouth = "scream";
        pose.wide = 1;
        pose.lean = mix(pose.lean, 0, panic);
        // A hop of pure surprise, legs going, and then all of it at once.
        y = -Math.sin(clamp(air / HANG) * Math.PI) * 14 + down * down * G * 1.15;
        pull = clamp(down / 0.3);

        /* The pen goes up out of his hand and out of the picture, and is in no
           hurry to come back. It lands where he was. */
        const t = air / 1000;
        const T = PEN / 1000;
        const v = (REST.tip[1] - 40 + G * T * T) / T;
        flying.style.display = "";
        flying.setAttribute(
          "transform",
          `translate(${FEET[0] + mix(REST.tip[0], 2, clamp(t / T))} ${FEET[1] + REST.tip[1] - v * t + G * t * t}) rotate(${mix(34, 810, clamp(t / T))})`,
        );
      }
      strike(pose);
      him.setAttribute(
        "transform",
        `translate(${FEET[0]} ${FEET[1] + y}) scale(${1 - pull * 0.05} ${1 + pull * 0.09})`,
      );

      // ---- by the fingertips
      if (!grabbed && air > GRAB) {
        grabbed = true;
        bump(9, 460);
      }
      if (!struck && air > PEN) {
        struck = true;
        bump(5, 380);
      }
      hands.forEach((h, i) => {
        const on = air - GRAB - i * 45;
        const off = air - PEN - 40 - i * 90;
        const slap = on > 0 ? mix(1.25, 1, out(clamp(on / 130))) : 0;
        const slip = step(on, 180, PEN - GRAB) * 0.3 + clamp(off / 110) * 0.7;
        const shake = on > 180 && off < 0 ? Math.sin(on / 17 + i) * 0.35 : 0;
        h.setAttribute("transform", `translate(${FEET[0] + (i ? 38 : -38) + shake} 0) scale(1 ${slap * (1 - slip)})`);
      });

      if (lead) lead.style.opacity = `${step(air, HANG + 500, GRAB + 420)}`;

      if (clock >= end) {
        finish();
        arrive();
        return;
      }
      frame = requestAnimationFrame(tick);
    };

    let over = false;
    const finish = () => {
      if (over) return;
      over = true;
      cancelAnimationFrame(frame);
      removeEventListener("pointerdown", hurry);
      if (mark) mark.style.visibility = "";
      if (lead) lead.style.opacity = "";
      unlock();
    };
    frame = requestAnimationFrame(tick);
    return finish;
  }, []);

  return (
    <div ref={root} className={`${styles.loader} ${inks}`} aria-hidden="true">
      <div className={styles.above} data-l="above" />
      <div className={styles.below} data-l="below" />
      <div className={styles.scene} data-l="scene">
        <div className={styles.edge} data-l="edge" />
        <svg className={styles.guides} viewBox={`0 0 ${W} ${H}`}>
          {GUIDES.map(([x1, y1, x2, y2], i) => (
            <line key={i} data-l="guide" x1={x1} y1={y1} x2={x2} y2={y2} pathLength={1} strokeDasharray="0 1" />
          ))}
        </svg>
        <div className={styles.stage}>
          <svg className={styles.set} data-l="set" viewBox="0 0 480 360">
            <g data-l="him" transform={`translate(${FEET[0]} ${FEET[1]})`}>
              <Designer />
            </g>
            <g data-l="flying" style={{ display: "none" }}>
              <LoosePen />
            </g>
          </svg>
        </div>
        <svg className={styles.hold} viewBox="0 -12 480 40">
          <g data-l="hand" transform="scale(1 0)"><Fingers /></g>
          <g data-l="hand" transform="scale(1 0)"><Fingers flip /></g>
        </svg>
        <svg className={styles.logo} data-l="logo" viewBox={`0 0 ${W} ${H}`}>
          <clipPath id="draft-pour">
            {/* Pours in along the mark's own forty-five. */}
            <rect data-l="pour" x={-250} y={-250} width={250} height={500} transform="rotate(45)" />
          </clipPath>
          <g clipPath="url(#draft-pour)">
            {LOGO_PARTS.map((part, i) => (
              <path key={i} d={part.d} fill={`var(--mark-${part.tone})`} />
            ))}
          </g>
          {LOGO_PARTS.map((part, i) => (
            <path key={i} data-l="ink" d={part.d} className={styles.ink} strokeDasharray="0 9999" />
          ))}
          {LOGO_PARTS.flatMap((part, i) =>
            part.nodes.map((n) => (
              <g key={`${i}-${n.at}`} transform={`translate(${n.on[0]} ${n.on[1]})`} data-l="node" data-part={i} data-at={n.at}>
                <path
                  className={styles.handle}
                  d={[n.back, n.fwd]
                    .map((h) => (h ? `M0 0L${(h[0] - n.on[0]) * 1.6} ${(h[1] - n.on[1]) * 1.6}` : ""))
                    .join("")}
                />
                <rect className={styles.anchor} x={-1.7} y={-1.7} width={3.4} height={3.4} />
              </g>
            )),
          )}
        </svg>
      </div>
    </div>
  );
}
