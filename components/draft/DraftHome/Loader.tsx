"use client";

import { useEffect, useRef } from "react";
import { LOGO_BOX, LOGO_PARTS } from "@/content/logo";
import { lockPage } from "@/lib/pageLock";
import { arrive, BOOT, booting } from "./arrival";
import { CASES } from "./cases";
import Designer, { strike } from "./Designer";
import { REST, type Pose } from "./pose";
import styles from "./Loader.module.css";

/* He stands at (150, 360) in a 480 by 360 box whose bottom is the card's top. */
const FEET = [150, 360] as const;

/** Beats, in ms at normal pace. */
const LOOK = 420;
const DRAW = 2500;
const HOP = 170;
const FILL = 420;
const ADMIRE = 380;
const FLY = 900;
const NOTICE = 520;
const FALL = 1150;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
const inOut = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);

/** The first screen is on the page: type, and the picture on the card. */
function ready(): Promise<unknown> {
  const poster = new Image();
  poster.src = CASES[0].still;
  return Promise.allSettled([document.fonts.ready, poster.decode()]);
}

/**
 * The opening, once, on a first visit.
 *
 * He draws the logo with the pen tool while the page loads behind him. When it
 * is loaded the logo flies to its place on the introduction card, the page he
 * was standing in front of appears, and he finds out what he is standing on.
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
    const sheet = find<HTMLElement>("sheet");
    const him = find<SVGGElement>("him");
    const set = find<SVGSVGElement>("set");
    const floor = find<SVGLineElement>("floor");
    const logo = find<SVGSVGElement>("logo");
    const inks = [...el.querySelectorAll<SVGPathElement>('[data-l="ink"]')];
    const fills = [...el.querySelectorAll<SVGPathElement>('[data-l="fill"]')];
    const nodes = [...el.querySelectorAll<SVGGElement>('[data-l="node"]')];
    const mark = document.querySelector<SVGSVGElement>("[data-draft-mark]");
    const card = document.querySelector<HTMLElement>("[data-stage]");
    const lead = document.querySelector<HTMLElement>("[data-draft-lead]");

    const lens = inks.map((p) => p.getTotalLength());
    const total = lens.reduce((a, b) => a + b, 0);
    inks.forEach((p, i) => {
      p.style.strokeDasharray = `${lens[i]} ${lens[i]}`;
      p.style.strokeDashoffset = `${lens[i]}`;
    });
    if (mark) mark.style.visibility = "hidden";
    if (lead) lead.style.opacity = "0";

    /* The logo and the puppet are two drawings; this is one in the other's
       units, so that the pen is on the line and not near it. */
    const a = set.getBoundingClientRect();
    const b = logo.getBoundingClientRect();
    const unit = a.width / 480;
    const s = b.width / LOGO_BOX.w / unit;
    const ox = (b.left - a.left) / unit - FEET[0];
    const oy = (b.top - a.top) / unit - FEET[1];
    const onLogo = (x: number, y: number) => [ox + x * s, oy + y * s] as const;

    /* One span of the clock per path, with a hop between them. */
    let t0 = LOOK;
    const spans = lens.map((len) => {
      const span = { from: t0, to: t0 + (DRAW * len) / total };
      t0 = span.to + HOP;
      return span;
    });
    const drawn = t0 - HOP;
    const filled = drawn + FILL;
    const gate = filled + ADMIRE;
    const flown = gate + FLY;
    // He is still watching it go when the ground turns out not to be there.
    const seen = flown - 260 + NOTICE;
    const end = seen + FALL;

    const points = inks.map((p, i) => {
      const at = (f: number) => {
        const q = p.getPointAtLength(f * lens[i]);
        return onLogo(q.x, q.y);
      };
      return at;
    });
    const start = points[0](0);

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
    let bumped = false;
    let home: { x: number; y: number; k: number } | null = null;
    let tip: readonly [number, number] = REST.tip;
    let aim = REST.aim;

    const tick = (now: number) => {
      const dt = Math.min(50, now - before);
      before = now;
      /* Faster when there is nothing to wait for. The drawing carries the
         extra; the fall is always at the speed things fall. */
      const target = clock > flown ? 1 : (loaded ? 1.35 : 1) * (hurried ? 1.7 : 1);
      pace += (target - pace) * Math.min(1, dt / 200);
      clock += dt * pace;
      if (clock > gate && !loaded) {
        clock = gate;
        held += dt;
      }
      idle += dt;

      // ---- the drawing
      let goal: readonly [number, number] = start;
      let wanted = REST.aim;
      let inking = false;
      spans.forEach((span, i) => {
        const f = clamp((clock - span.from) / (span.to - span.from));
        const e = mix(f, smooth(f), 0.6);
        inks[i].style.strokeDashoffset = `${lens[i] * (1 - e)}`;
        nodes.forEach((n) => {
          if (Number(n.dataset.part) !== i) return;
          const on = f > 0 && e >= Number(n.dataset.at) - 0.001;
          const near = on ? 1 - clamp((e - Number(n.dataset.at)) / 0.16) : 0;
          const left = 1 - clamp((clock - drawn) / FILL);
          (n.firstElementChild as SVGElement).style.opacity = `${near}`;
          (n.lastElementChild as SVGElement).style.opacity = `${on ? left : 0}`;
        });
        if (clock >= span.from) {
          inking = f < 1;
          goal = points[i](e);
          const next = spans[i + 1];
          if (f >= 1 && next && clock < next.from) {
            const h = (clock - span.to) / HOP;
            const p1 = points[i + 1](0);
            goal = [mix(goal[0], p1[0], h), mix(goal[1], p1[1], h) - Math.sin(h * Math.PI) * 16];
          }
        }
      });
      const wash = clamp((clock - drawn) / FILL);
      fills.forEach((p, i) => {
        p.style.opacity = `${smooth(clamp(wash * 1.6 - i * 0.3))}`;
      });
      inks.forEach((p) => {
        p.style.opacity = `${1 - wash}`;
      });

      const pose: Pose = { ...REST };
      const breath = Math.sin(idle / 520);
      const lift = clamp((clock - drawn) / 420);
      if (clock < drawn) {
        wanted = mix(14, -30, clamp((-goal[1] - 95) / 140));
      } else {
        // Done: pen down by his side, a step back to look at it.
        const tap = held ? Math.max(0, Math.sin(held / 150)) * 7 : 0;
        goal = [mix(goal[0], 78, smooth(lift)), mix(goal[1], -74 - tap, smooth(lift))];
        wanted = mix(-10, 34, smooth(lift));
      }
      const follow = inking ? 1 : Math.min(1, dt / 60);
      tip = clock < LOOK ? [mix(REST.tip[0], start[0], smooth(clamp(clock / LOOK))), mix(REST.tip[1], start[1], smooth(clamp(clock / LOOK)))] : [mix(tip[0], goal[0], follow), mix(tip[1], goal[1], follow)];
      aim += (wanted - aim) * Math.min(1, dt / 90);
      pose.tip = tip;
      pose.aim = aim;
      const reach = clamp((tip[0] - 90) / 175);
      pose.lean = mix(-3, 17, reach) + breath * 0.5;
      // His eyes are on the point of the pen.
      pose.head = mix(-13, 12, clamp((tip[1] + 245) / 145)) + breath * 0.6;
      if (clock > drawn) {
        pose.lean = mix(pose.lean, -4, smooth(lift)) + breath * 0.4;
        pose.head = mix(pose.head, -3, smooth(lift));
      }

      // ---- the logo goes home, and the page turns up
      if (clock > gate) {
        if (!home && mark) {
          const m = mark.getBoundingClientRect();
          home = { x: m.left - b.left, y: m.top - b.top, k: m.width / b.width };
        }
        const f = clamp((clock - gate) / FLY);
        if (home) {
          const wind = Math.sin(clamp(f / 0.22) * Math.PI) * 0.05;
          const e = inOut(clamp((f - 0.1) / 0.9));
          const k = mix(1, home.k, e) + wind;
          const x = home.x * e - (wind * b.width) / 2;
          const y = home.y * e - Math.sin(e * Math.PI) * 26 * unit - (wind * b.height) / 2;
          logo.style.transform = `translate(${x}px, ${y}px) scale(${k})`;
        }
        // The page comes up under it, once it is on its way.
        const show = smooth(clamp((f - 0.28) / 0.5));
        sheet.style.opacity = `${1 - show}`;
        floor.style.opacity = `${1 - show}`;
        // He watches it go over his head.
        const track = smooth(clamp(f / 0.6));
        pose.head = mix(-3, -24, track);
        pose.lean = mix(-4, -7, track);
        if (f >= 1 && mark && mark.style.visibility) {
          mark.style.visibility = "";
          logo.style.visibility = "hidden";
        }
      }

      // ---- he looks down
      const down = clamp((clock - (seen - NOTICE)) / 260);
      if (down > 0) {
        pose.head = mix(pose.head, 26, smooth(down));
        pose.lean = mix(pose.lean, 3, smooth(down));
      }

      // ---- and falls
      let drop = 0;
      let spin = 0;
      const air = (clock - seen) / FALL;
      if (air > 0) {
        const panic = smooth(clamp(air / 0.14));
        pose.flail = panic;
        pose.wave = (clock - seen) / 1000;
        pose.shut = mix(REST.shut, 7, panic);
        pose.head = mix(pose.head, -14, panic);
        pose.lean = mix(pose.lean, -6, panic);
        pose.loose = true;
        // A hang, a hop of pure surprise, and then all of it at once.
        const t = clamp(air);
        drop = -Math.sin(clamp(t / 0.42) * Math.PI) * 18 + Math.max(0, t - 0.4) ** 2 * 1250;
        spin = Math.max(0, t - 0.4) * -14;
        const pen = him.querySelector<SVGGElement>('[data-d="pen"]');
        if (pen && !pen.dataset.x) {
          pen.dataset.x = `${tip[0]}`;
          pen.dataset.y = `${tip[1]}`;
        }
        pen?.setAttribute(
          "transform",
          `translate(${Number(pen.dataset.x) + t * 70} ${Number(pen.dataset.y) - t * 330 + t * t * 760 - drop}) rotate(${aim + t * 420})`,
        );
      }
      strike(him, pose);
      him.setAttribute("transform", `translate(${FEET[0]} ${FEET[1] + drop}) rotate(${spin} 0 -110)`);

      if (lead) lead.style.opacity = `${smooth(clamp((clock - seen - FALL * 0.62) / (FALL * 0.38)))}`;

      // The card feels him land somewhere behind it.
      if (!bumped && air > 0.97) {
        bumped = true;
        card?.animate(
          { transform: ["none", "translateY(7px)", "translateY(-2px)", "none"] },
          { duration: 420, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" },
        );
      }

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
    <div ref={root} className={styles.loader} aria-hidden="true">
      <div className={styles.sheet} data-l="sheet" />
      <div className={styles.stage}>
        <svg className={styles.set} data-l="set" viewBox="0 0 480 360">
          <line className={styles.floor} data-l="floor" x1="70" y1="359" x2="420" y2="359" />
          <g data-l="him" transform={`translate(${FEET[0]} ${FEET[1]})`}>
            <Designer />
          </g>
        </svg>
      </div>
      <svg className={styles.logo} data-l="logo" viewBox={`0 0 ${LOGO_BOX.w} ${LOGO_BOX.h}`}>
        {LOGO_PARTS.map((part, i) => (
          <path key={i} data-l="fill" d={part.d} fill={`var(--mark-${part.tone})`} opacity={0} />
        ))}
        {LOGO_PARTS.map((part, i) => (
          <path key={i} data-l="ink" d={part.d} className={styles.ink} strokeDasharray="0 9999" />
        ))}
        {LOGO_PARTS.flatMap((part, i) =>
          part.nodes.map((n) => (
            <g key={`${i}-${n.at}`} data-l="node" data-part={i} data-at={n.at}>
              <path
                className={styles.handle}
                d={[n.back, n.fwd]
                  .map((h) => (h ? `M${n.on[0]} ${n.on[1]}L${h[0]} ${h[1]}` : ""))
                  .join("")}
              />
              <rect className={styles.anchor} x={n.on[0] - 1.7} y={n.on[1] - 1.7} width={3.4} height={3.4} />
            </g>
          )),
        )}
      </svg>
    </div>
  );
}
