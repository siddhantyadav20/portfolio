"use client";

import { useEffect, useRef, useState } from "react";
import { WORDS } from "./cases";
import { afterArrival } from "./arrival";
import styles from "./DraftHome.module.css";

const REST = WORDS[0];
const TYPE = 78;
const ERASE = 42;
const HOLD = 1250;

/**
 * "I design." and the other things he does.
 *
 * Types each value, waits, takes it back, types the next. One lap, and then it
 * rests on the first: a line that never stops moving pulls the eye off the work
 * underneath it for as long as the page is open. Pointing at it runs it again.
 *
 * The resting word is what the server sends and what a screen reader hears.
 */
export default function TypedWord() {
  const [text, setText] = useState<string>(REST);
  const [typing, setTyping] = useState(false);
  const run = useRef<() => void>(() => {});

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    let busy = false;

    const lap = () => {
      if (busy) return;
      busy = true;
      setTyping(true);
      const queue = [...WORDS.slice(1), REST];
      let word: string = REST;
      let at = word.length;

      const erase = () => {
        at -= 1;
        setText(word.slice(0, at));
        if (at > 0) timer = window.setTimeout(erase, ERASE);
        else {
          word = queue.shift() ?? REST;
          timer = window.setTimeout(type, 160);
        }
      };
      const type = () => {
        at += 1;
        setText(word.slice(0, at));
        if (at < word.length) {
          // A hand is not a metronome.
          timer = window.setTimeout(type, TYPE + ((at * 37) % 5) * 14 - 20);
        } else if (queue.length > 0) {
          timer = window.setTimeout(erase, HOLD);
        } else {
          timer = window.setTimeout(() => {
            busy = false;
            setTyping(false);
          }, 1600);
        }
      };
      timer = window.setTimeout(erase, 500);
    };

    run.current = lap;
    const off = afterArrival(() => {
      timer = window.setTimeout(lap, 1500);
    });
    return () => {
      off();
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <em onPointerEnter={() => run.current()}>
      <span className="srOnly">{REST}.</span>
      <span aria-hidden="true">
        {text}
        <span className={styles.caret} data-on={typing || undefined} />
        <span className={styles.stop} data-off={typing || undefined}>
          .
        </span>
      </span>
    </em>
  );
}
