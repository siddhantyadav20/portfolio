"use client";

import { useEffect, useRef, useState } from "react";
import look from "@/components/site/look.module.css";
import { SUTURO } from "@/components/site/sections";
import { prefersQuiet } from "@/lib/sound";
import { useVisible } from "@/lib/visible";
import craft from "../Craft.module.css";
import { clamp, everyFrame, mix, smooth, Spring } from "../spring";
import { SEATS, SOURCE, SPREAD } from "./allotted";
import { inIndia, placeOf, rankAt, rowAt } from "./axis";
import styles from "./Suturo.module.css";

const STEPS = 1000;
/** Where it starts, and where it wanders to before it is touched. */
const START = placeOf(4450);
const TOUR = [placeOf(620), placeOf(21000), START];

/**
 * Suturo, one line of it: put a rank on the line and see what was allotted
 * there. Real rows from a real result; see allotted.ts for which, and for what
 * this must never turn into.
 *
 * The app itself opens in a tab of its own, because it does not let itself be
 * framed.
 */
export default function Suturo() {
  const card = useRef<HTMLElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const tag = useRef<HTMLSpanElement>(null);
  const bars = useRef<SVGSVGElement>(null);
  const goal = useRef(START);
  const [asked, setAsked] = useState(false);
  const [rank, setRank] = useState(() => rankAt(START));
  const input = useRef<HTMLInputElement>(null);
  const visible = useVisible(card, "0px");

  useEffect(() => {
    const ol = list.current;
    if (!ol || !visible) return;
    const at = new Spring(rowAt(goal.current), 260, 30);
    const lit = [...bars.current!.children] as SVGRectElement[];
    const rows = [...ol.children] as HTMLElement[];
    const quiet = prefersQuiet();
    let leg = 0;
    let clock = -1.6;
    let from = goal.current;
    let drawn = -1;
    return everyFrame((dt) => {
      if (!asked && !quiet && leg < TOUR.length) {
        clock += dt;
        const k = smooth(clamp(clock / 2.4));
        goal.current = mix(from, TOUR[leg], k);
        if (clock > 3.9) {
          from = TOUR[leg++];
          clock = 0;
        }
        setRank(rankAt(goal.current));
        input.current!.value = String(Math.round(goal.current * STEPS));
      }
      const going = at.to(rowAt(goal.current), dt);
      if (!going && drawn === goal.current) return;
      drawn = goal.current;
      const high = rows[0].offsetHeight;
      ol.style.transform = `translateY(${-at.at * high}px)`;
      rows.forEach((row, i) => {
        const far = Math.abs(i - at.at);
        if (far < 4) row.style.opacity = String(clamp(1.06 - far * 0.5, 0.12, 1));
      });
      tag.current!.style.left = `${goal.current * 100}%`;
      lit.forEach((bar, i) => {
        const far = Math.abs((i + 0.5) / lit.length - goal.current) * lit.length;
        bar.style.opacity = String(0.26 + 0.74 * Math.exp(-far * far * 0.22));
      });
    });
  }, [visible, asked]);

  const most = Math.max(...SPREAD);
  return (
    <article ref={card} className={`${craft.card} ${craft.suturo}`}>
      <h2 className={craft.title}>Suturo</h2>
      <p className={craft.line}>Past medical seat allotments, by rank</p>
      <a
        href={SUTURO}
        target="_blank"
        rel="noreferrer"
        className={`${look.glass} ${craft.live} ${styles.go}`}
        data-press=""
      >
        Open the app
        <svg viewBox="0 0 12 12" aria-hidden="true">
          <path d="M3.6 8.4 8.4 3.6M4.6 3.6h3.8v3.8" />
        </svg>
      </a>

      <div className={styles.reel} aria-hidden="true">
        <ol ref={list}>
          {SEATS.map(([first, last, seats, course, college], i) => (
            <li key={i}>
              <span className={styles.course}>{course}</span>
              <span className={styles.college}>{college}</span>
              <span className={styles.air}>{first === last ? inIndia(first) : `${inIndia(first)} – ${inIndia(last)}`}</span>
              <span className={styles.seats}>{seats === 1 ? "1 seat" : `${seats} seats`}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className={styles.scale}>
        <svg ref={bars} className={styles.bars} viewBox={`0 0 ${SPREAD.length} 100`} preserveAspectRatio="none" aria-hidden="true">
          {SPREAD.map((n, i) => {
            const h = n ? 5 + (n / most) * 95 : 0;
            return <rect key={i} x={i + 0.18} y={100 - h} width={0.64} height={h} />;
          })}
        </svg>
        <span ref={tag} className={styles.tag} style={{ left: `${START * 100}%` }} aria-hidden="true">
          <span className={styles.rank}>AIR {inIndia(rank)}</span>
        </span>
        <input
          ref={input}
          type="range"
          className={styles.range}
          min={0}
          max={STEPS}
          defaultValue={Math.round(START * STEPS)}
          aria-label="All India Rank"
          aria-valuetext={`All India Rank ${inIndia(rank)}. Near it: ${nearest(rank)}`}
          onPointerDown={() => setAsked(true)}
          onChange={(e) => {
            setAsked(true);
            goal.current = Number(e.target.value) / STEPS;
            setRank(rankAt(goal.current));
          }}
        />
        <span className={styles.ends} aria-hidden="true">
          {[1, 10, 100, 1000, 10000, 100000].map((n) => (
            <span key={n} style={{ left: `${placeOf(n) * 100}%` }}>{n === 100000 ? "1L" : n >= 1000 ? `${n / 1000}k` : n}</span>
          ))}
        </span>
      </div>
      <p className={styles.source}>
        Some of the open All India seats in{" "}
        <a href={SOURCE} target="_blank" rel="noreferrer">MCC’s 2025 Round 1 result</a>. Not a prediction.
      </p>
    </article>
  );
}

function nearest(rank: number) {
  const [, , , course, college] = SEATS[Math.round(rowAt(placeOf(rank)))];
  return `${course}, ${college}`;
}
