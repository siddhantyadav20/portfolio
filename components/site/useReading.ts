"use client";

import { useEffect, useRef, useState } from "react";

/** Past here the page has left its top. */
const TOP = 96;
/** How far one way counts as meaning it. Back up takes more, so that a finger
 *  settling does not bring the tabs down over the line being read. */
const DOWN = 28;
const UP = 72;
/** An open card is put away once the page has moved this far under it. */
const LEFT = 160;

export type Reading = { away: boolean; down: boolean };

/** One step of it: where the page is now, and what that makes of the header. */
export function readingAt(was: Reading & { y: number; run: number }, y: number) {
  const moved = y - was.y;
  const run = Math.sign(moved) === Math.sign(was.run) ? was.run + moved : moved;
  if (y <= TOP) return { y, run, away: false, down: false };
  return { y, run, away: true, down: run > DOWN ? true : run < -UP ? false : was.down };
}

/**
 * Whether the reader is in the middle of something, from which way the page is
 * going. `onLeave` is for whatever was open over the text.
 */
export function useReading(on: boolean, onLeave: () => void): Reading {
  const [state, setState] = useState<Reading>({ away: false, down: false });
  const leave = useRef(onLeave);
  useEffect(() => {
    leave.current = onLeave;
  });

  useEffect(() => {
    if (!on) return;
    let at = { y: window.scrollY, run: 0, away: false, down: false };
    let from = at.y;
    const put = () => setState((s) => (s.away === at.away && s.down === at.down ? s : { away: at.away, down: at.down }));

    const read = () => {
      const was = at;
      at = readingAt(at, window.scrollY);
      if (at.away !== was.away || at.down !== was.down) put();
      if (Math.abs(at.y - from) > LEFT) {
        from = at.y;
        leave.current();
      }
    };
    // Opening the card starts the distance again.
    const mark = () => (from = window.scrollY);

    const first = requestAnimationFrame(read);
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("click", mark, true);
    return () => {
      cancelAnimationFrame(first);
      window.removeEventListener("scroll", read);
      window.removeEventListener("click", mark, true);
      setState({ away: false, down: false });
    };
  }, [on]);

  return state;
}
