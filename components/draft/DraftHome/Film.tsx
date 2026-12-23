"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import type { Case } from "./cases";
import styles from "./Stage.module.css";

/**
 * One study's picture, full size: its trailer, or its still until it has one.
 *
 * The thumbnail shows the same film, in step. A second <video> would be a
 * second decoder that drifts, so the thumbnail is a canvas painted from
 * whichever frame this one has just presented.
 */
export default function Film({
  study,
  up,
  live: near,
  onFrame,
}: {
  study: Case;
  /** The one showing, and not taken apart for its numbers. */
  up: boolean;
  /** Enough of the card is on screen for it to be worth moving. */
  live: boolean;
  /** Every time the film presents a frame. Must be stable. */
  onFrame: (film: HTMLVideoElement) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const live = up && near;

  useEffect(() => {
    const film = video.current;
    if (!film) return;

    const paint = () => {
      if (film.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) onFrame(film);
    };

    /* Safari before 15.4 and old Firefox have no frame callback. `timeupdate`
       is four times a second, which is enough at 142px wide. */
    let handle = 0;
    const perFrame = "requestVideoFrameCallback" in film;
    const tick = () => {
      paint();
      handle = film.requestVideoFrameCallback(tick);
    };
    if (perFrame) handle = film.requestVideoFrameCallback(tick);
    else (film as HTMLVideoElement).addEventListener("timeupdate", paint);
    film.addEventListener("loadeddata", paint);
    paint();
    return () => {
      if (perFrame) film.cancelVideoFrameCallback(handle);
      film.removeEventListener("timeupdate", paint);
      film.removeEventListener("loadeddata", paint);
    };
  }, [onFrame]);

  /* Started here rather than with `autoplay`, so a visitor who asked for less
     motion gets the still and nothing that moves. It is also what starts the
     download: eight megabytes asked for in the HTML would be sharing the line
     with the code that makes the page work. */
  useEffect(() => {
    const film = video.current;
    if (!film) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const follow = () => {
      if (live && !calm.matches) film.play().catch(() => {});
      else film.pause();
    };
    follow();
    calm.addEventListener("change", follow);
    return () => calm.removeEventListener("change", follow);
  }, [live]);

  if (study.film) {
    return (
      <video
        ref={video}
        className={styles.film}
        src={study.film}
        poster={study.still}
        muted
        loop
        playsInline
        preload="none"
        aria-hidden="true"
        tabIndex={-1}
      />
    );
  }
  return (
    <Image
      src={study.still}
      alt=""
      width={1600}
      height={900}
      unoptimized
      loading="lazy"
      className={styles.film}
      data-drift={up ? (near ? "on" : "held") : undefined}
    />
  );
}
