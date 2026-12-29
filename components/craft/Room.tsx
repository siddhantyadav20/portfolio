"use client";

import { useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import look from "@/components/site/look.module.css";
import { useModalShell } from "@/lib/modalShell";
import styles from "./Room.module.css";

/**
 * What a card on Craft opens into: the whole of the thing, over the page, with
 * the way back above it. See useRoom for how it gets here.
 */
export default function Room({
  name,
  label,
  out,
  ground,
  sideways,
  onClose,
  onEscape,
  children,
}: {
  /** The view-transition name it shares with its card. */
  name: string;
  label: string;
  /** The same thing at its own address. */
  out: string;
  ground?: string;
  /** Lies down on a phone held upright, for something wide. */
  sideways?: boolean;
  onClose: () => void;
  /** True if Escape was for something in here. */
  onEscape?: () => boolean;
  children: ReactNode;
}) {
  const room = useRef<HTMLDivElement>(null);
  useModalShell({ active: true, rootRef: room, onClose, onEscape });

  return createPortal(
    <div
      ref={room}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      data-lenis-prevent=""
      className={`${look.tokens} ${styles.room}`}
      style={{ viewTransitionName: name, ["--room" as string]: ground }}
    >
      <div className={styles.turn} data-sideways={sideways || undefined}>
        <div className={styles.bar}>
          <button type="button" onClick={onClose} className={styles.back}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M9.75 3.5 5.25 8l4.5 4.5" />
            </svg>
            Back to Craft
          </button>
          <a href={out} target="_blank" rel="noreferrer" className={styles.out}>
            Open in its own tab
          </a>
        </div>
        <div className={styles.inside}>{children}</div>
      </div>
    </div>,
    document.body,
  );
}
