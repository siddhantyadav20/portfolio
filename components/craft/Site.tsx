"use client";

import { useRef, useState } from "react";
import styles from "./Room.module.css";

/**
 * A whole other site, filling a room. Nothing of it is asked for until the room
 * is open, and what is behind it shows until it has something of its own.
 *
 * The site has to allow it: Suturo's vercel.json names sidbuilds.in and nobody
 * else, so from localhost or a preview it is a blank page.
 */
export default function Site({ src, title, allow }: { src: string; title: string; allow?: string }) {
  const site = useRef<HTMLIFrameElement>(null);
  const [there, setThere] = useState(false);

  return (
    <iframe
      ref={site}
      className={styles.site}
      src={src}
      title={title}
      allow={allow}
      data-there={there || undefined}
      onLoad={() => {
        setThere(true);
        // The keys are the site's from here.
        site.current?.focus();
      }}
    />
  );
}
