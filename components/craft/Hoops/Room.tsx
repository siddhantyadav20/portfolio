"use client";

import { useRef, useState } from "react";
import { HOOPS } from "@/components/site/sections";
import Room from "../Room";
import styles from "./Hoops.module.css";

/**
 * The whole game, here. It is its own site in a frame, so nobody leaves, and
 * nothing of it is asked for until the card is opened.
 */
export default function Game({ name, onClose }: { name: string; onClose: () => void }) {
  const game = useRef<HTMLIFrameElement>(null);
  const [in_, setIn] = useState(false);

  return (
    <Room name={name} label="Hoops 3v3" out={HOOPS} sideways onClose={onClose}>
      <div className={styles.gym}>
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
    </Room>
  );
}
