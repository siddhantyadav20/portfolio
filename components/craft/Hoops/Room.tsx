"use client";

import { HOOPS } from "@/components/site/sections";
import Room from "../Room";
import Site from "../Site";
import styles from "./Hoops.module.css";

/** The whole game, here. It is its own site in a frame, so nobody leaves. */
export default function Game({ name, onClose }: { name: string; onClose: () => void }) {
  return (
    <Room name={name} label="Hoops 3v3" out={HOOPS} sideways onClose={onClose}>
      <div className={styles.gym}>
        <Site
          src={HOOPS}
          title="Hoops 3v3, the game"
          allow="autoplay; fullscreen; gamepad; screen-wake-lock; clipboard-write"
        />
      </div>
    </Room>
  );
}
