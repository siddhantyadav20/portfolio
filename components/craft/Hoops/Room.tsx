"use client";

import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import look from "@/components/site/look.module.css";
import { HOOPS } from "@/components/site/sections";
import { useModalShell } from "@/lib/modalShell";
import styles from "./Hoops.module.css";

/**
 * The whole game, here. It is its own site in a frame, so nobody leaves, and
 * nothing of it is asked for until the card is opened.
 */
export default function Room({
  name,
  onClose,
}: {
  name: string;
  onClose: () => void;
}) {
  const room = useRef<HTMLDivElement>(null);
  const game = useRef<HTMLIFrameElement>(null);
  const [in_, setIn] = useState(false);
  useModalShell({ active: true, rootRef: room, onClose });

  return createPortal(
    <div
      ref={room}
      role="dialog"
      aria-modal="true"
      aria-label="Hoops 3v3"
      data-lenis-prevent=""
      className={`${look.tokens} ${styles.room}`}
      style={{ viewTransitionName: name }}
    >
      <div className={styles.turn}>
        <div className={styles.bar}>
          <button type="button" onClick={onClose} className={styles.back}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M9.75 3.5 5.25 8l4.5 4.5" />
            </svg>
            Back to Craft
          </button>
          <a
            href={HOOPS}
            target="_blank"
            rel="noreferrer"
            className={styles.out}
          >
            Open in its own tab
          </a>
        </div>
        <div className={styles.stage}>
          <iframe
            ref={game}
            className={styles.frame}
            src={HOOPS}
            title="Hoops 3v3, the game"
            allow="autoplay; fullscreen; gamepad; screen-wake-lock; clipboard-write"
            data-in={in_ || undefined}
            onLoad={() => {
              setIn(true);
              // The keys are the game's from here.
              game.current?.focus();
            }}
          />
        </div>
      </div>
    </div>,
    document.body,
  );
}
