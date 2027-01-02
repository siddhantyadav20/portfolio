"use client";

import Image from "next/image";
import { useState } from "react";
import { did } from "@/components/chat/visit";
import HeadChart from "@/components/home/AboutModal/HeadChart";
import { about } from "@/content/site";
import styles from "./About.module.css";

const { portrait, dissect } = about;

/** Him, and what is in his head, for whoever presses on it. */
export default function Portrait() {
  const [open, setOpen] = useState(false);
  return (
    <button
      type="button"
      className={styles.portrait}
      data-open={open || undefined}
      aria-pressed={open}
      onClick={() => {
        setOpen(!open);
        if (!open) did("head-opened");
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.preventDefault();
          setOpen(false);
        }
      }}
    >
      <Image src={portrait.src} alt={portrait.alt} fill preload sizes="(max-width: 700px) 100vw, 480px" className={styles.him} />
      <span className={styles.head} aria-hidden={!open}>
        <HeadChart inset />
      </span>
      <span className={styles.inside}>{open ? dissect.close : dissect.hint}</span>
    </button>
  );
}
