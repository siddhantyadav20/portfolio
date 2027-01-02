"use client";

import { useEffect, useRef, useState } from "react";
import { LOGO_BOX } from "@/content/logo";
import { did, thing } from "@/components/chat/visit";
import { prefersQuiet } from "@/lib/sound";
import { useVisible } from "@/lib/visible";
import craft from "../Craft.module.css";
import Piece from "../Piece";
import { everyFrame } from "../spring";
import { twang } from "../twang";
import { Jelly, type Hold } from "./jelly";
import styles from "./Mark.module.css";

/** The picture, in the logo's units: it is drawn a quarter bigger than them.
    The card's own shape, which is what a finger is measured against. */
const W = 402 / 1.25;
const H = 288 / 1.25;
const LEFT = (LOGO_BOX.w - W) / 2;
const TOP = (LOGO_BOX.h - H) / 2 + 3;
const VIEW = `${LEFT} ${TOP} ${W} ${H}`;
const f = (n: number) => n.toFixed(2);

const REST = new Jelly();
const drawn = (j: Jelly, near: Hold | null) => {
  let squares = "";
  let lines = "";
  let knobs = "";
  const box = (x: number, y: number, r: number) => `M${f(x - r)} ${f(y - r)}h${f(r * 2)}v${f(r * 2)}h${f(-r * 2)}Z`;
  const knob = (x: number, y: number, r: number) => `M${f(x - r)} ${f(y)}a${r} ${r} 0 1 0 ${f(r * 2)} 0a${r} ${r} 0 1 0 ${f(-r * 2)} 0`;
  let one = "";
  for (let i = 0; i < j.on.length; i++) {
    const [x, y] = j.at({ kind: "on", i });
    if (near?.i === i) one = near.kind === "on" ? box(x, y, 2.4) : "";
    squares += box(x, y, 1.55);
    for (const kind of ["back", "fwd"] as const) {
      if (!j[kind][i]) continue;
      const [a, b] = j.at({ kind, i });
      lines += `M${f(x)} ${f(y)}L${f(a)} ${f(b)}`;
      knobs += knob(a, b, 0.95);
      if (near?.i === i && near.kind === kind) one = knob(a, b, 1.8);
    }
  }
  return { squares, lines, knobs, one };
};
const STILL = drawn(REST, null);

/**
 * The logo, with its anchors on show. Take hold of one, or of a handle, and
 * bend it; let go, and it finds its own shape again.
 */
export default function Mark() {
  const card = useRef<HTMLElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const jelly = useRef<Jelly>(REST);
  const near = useRef<Hold | null>(null);
  const [used, setUsed] = useState(false);
  const [holding, setHolding] = useState(false);
  const visible = useVisible(card, "0px");

  useEffect(() => {
    const el = svg.current;
    if (!el || !visible) return;
    const j = (jelly.current = jelly.current === REST ? new Jelly() : jelly.current);
    const find = (n: string) => el.querySelector<SVGPathElement>(`[data-m="${n}"]`)!;
    const shapes = j.parts.map((_, i) => find(String(i)));
    const [squares, lines, knobs, one] = ["squares", "lines", "knobs", "one"].map(find);
    const alone = !used && !prefersQuiet();
    let wait = 1.4;
    let still = false;
    let was: Hold | null = null;
    return everyFrame((dt) => {
      // Left alone it gives a shiver now and then, to say what it is made of.
      if (alone && (wait -= dt) < 0) {
        wait = 4.6;
        const i = Math.floor(Math.random() * j.on.length);
        const a = Math.random() * Math.PI * 2;
        j.pluck(i, Math.cos(a) * 420, Math.sin(a) * 420);
      }
      const going = j.step(dt);
      if (!going && still && was === near.current) return;
      still = !going;
      was = near.current;
      shapes.forEach((s, i) => s.setAttribute("d", j.path(i)));
      const d = drawn(j, near.current);
      squares.setAttribute("d", d.squares);
      lines.setAttribute("d", d.lines);
      knobs.setAttribute("d", d.knobs);
      one.setAttribute("d", d.one);
    });
  }, [visible, used]);

  const place = (e: React.PointerEvent) => {
    const box = svg.current!.getBoundingClientRect();
    return { x: LEFT + ((e.clientX - box.left) / box.width) * W, y: TOP + ((e.clientY - box.top) / box.height) * H };
  };
  const drop = () => {
    const j = jelly.current;
    if (!j.held) return;
    const { what } = j.held;
    const [x, y] = j.at(what);
    const rest = what.kind === "on" ? j.on[what.i] : j[what.kind][what.i]!;
    const far = Math.hypot(x - rest[0], y - rest[1]) / 60;
    j.held = null;
    setHolding(false);
    did("logo-bent");
    twang(148 - far * 30, far * 0.9, 0.7);
  };

  return (
    <Piece half name="Soft logo" line="My mark, with every anchor point on a spring.">
      <article ref={card} {...thing("logo")} className={`${craft.card} ${craft.paper} ${craft.mark}`}>
        <svg ref={svg} viewBox={VIEW} className={styles.logo} data-held={holding || undefined} aria-hidden="true">
          {REST.parts.map(({ tone }, i) => (
            <path key={i} data-m={i} d={REST.path(i)} className={tone === "s" ? styles.toneS : styles.toneY} />
          ))}
          <path data-m="lines" d={STILL.lines} className={styles.lines} />
          <path data-m="knobs" d={STILL.knobs} className={styles.knobs} />
          <path data-m="squares" d={STILL.squares} className={styles.squares} />
          <path data-m="one" d="" className={styles.one} />
        </svg>
        <button
          type="button"
          className={styles.hands}
          aria-label="Bend my logo"
          onPointerMove={(e) => {
            const at = place(e);
            const j = jelly.current;
            if (j.held) j.held = { ...j.held, ...at };
            else if (e.pointerType === "mouse") near.current = j.nearest(at.x, at.y);
          }}
          onPointerLeave={() => {
            if (!jelly.current.held) near.current = null;
          }}
          onPointerDown={(e) => {
            if (e.button) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            const at = place(e);
            const what = jelly.current.nearest(at.x, at.y);
            near.current = what;
            jelly.current.held = { what, ...at };
            setUsed(true);
            setHolding(true);
          }}
          onPointerUp={drop}
          onPointerCancel={drop}
          onKeyDown={(e) => {
            if (e.key !== "Enter" && e.key !== " ") return;
            e.preventDefault();
            setUsed(true);
            const i = Math.floor(Math.random() * jelly.current.on.length);
            jelly.current.pluck(i, Math.random() > 0.5 ? 700 : -700, -500);
            twang(140, 0.6, 0.7);
          }}
        />
        <p className={craft.hint} data-gone={used || undefined} aria-hidden="true">Bend it</p>
      </article>
    </Piece>
  );
}
