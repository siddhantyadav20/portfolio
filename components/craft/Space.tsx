"use client";

import Image from "next/image";
import { useRef } from "react";
import { loadSurface, useCanvasOverlay } from "@/components/canvas/useCanvasOverlay";
import look from "@/components/site/look.module.css";
import { CANVAS_MORPH } from "@/content/canvas";
import { prefetchDiscArt } from "@/lib/discArt";
import { SOFT } from "./pictures";
import styles from "./Craft.module.css";

/** Everything the canvas needs, fetched in the moment before the click. */
const ready = () => {
  void loadSurface();
  prefetchDiscArt();
};

/**
 * The canvas, as a picture of itself, which the real one opens out of. Closing
 * it puts it back, so whoever went in from here comes back to here.
 *
 * It is a link to /canvas and works as one: in a new tab, or with no script.
 */
export default function Space() {
  const card = useRef<HTMLElement>(null);
  const { open, Surface, openCanvas, close } = useCanvasOverlay(card);

  return (
    <>
      <article
        ref={card}
        className={`${styles.card} ${styles.space}`}
        data-press=""
        style={open ? undefined : { viewTransitionName: CANVAS_MORPH }}
      >
        <Image
          src="/media/craft/workspace.webp"
          alt=""
          width={1104}
          height={792}
          unoptimized
          placeholder="blur"
          blurDataURL={SOFT.workspace}
          preload
          className={styles.picture}
        />
        <a
          href="/canvas"
          className={`${look.glass} ${styles.pill} ${styles.enter}`}
          onPointerEnter={ready}
          onPointerDown={ready}
          onFocus={ready}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            void openCanvas();
          }}
        >
          <span
            className={`inkIcon ${styles.pillIcon}`}
            style={{ ["--icon" as string]: "url(/icons/mouse-square.svg)" }}
          />
          Explore my WorkSpace
          <span className={styles.reach} />
        </a>
      </article>
      {open && Surface && <Surface onClose={close} />}
    </>
  );
}
