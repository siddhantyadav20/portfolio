"use client";

import { useEffect, useRef, type RefObject } from "react";
import styles from "./DraftHome.module.css";

const POSTER = "/media/draft-home/hero-poster.jpg";

/**
 * The hero footage and the small pictures of it.
 *
 * The frame shows the same film three times: full size, and again inside the
 * first and third thumbnails, in step. Three `<video>` elements would be three
 * decoders that drift apart, so there is one, and the thumbnails are canvases
 * painted from whichever frame it has just presented.
 */
export default function HeroMedia({
  children,
}: {
  children: (mirror: {
    first: RefObject<HTMLCanvasElement | null>;
    third: RefObject<HTMLCanvasElement | null>;
  }) => React.ReactNode;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const first = useRef<HTMLCanvasElement>(null);
  const third = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const film = video.current;
    if (!film) return;

    const paint = () => {
      if (film.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
      for (const canvas of [first.current, third.current]) {
        if (!canvas) continue;
        const dpr = window.devicePixelRatio || 1;
        const w = Math.round(canvas.clientWidth * dpr);
        const h = Math.round(canvas.clientHeight * dpr);
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        const ctx = canvas.getContext("2d");
        if (!ctx) continue;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(film, 0, 0, w, h);
      }
    };

    let handle = 0;
    const tick = () => {
      paint();
      handle = film.requestVideoFrameCallback(tick);
    };
    /* Safari before 15.4 and old Firefox have no frame callback. `timeupdate`
       is four times a second, which is enough at 142px wide. */
    const perFrame = "requestVideoFrameCallback" in film;
    if (perFrame) handle = film.requestVideoFrameCallback(tick);
    else (film as HTMLVideoElement).addEventListener("timeupdate", paint);

    film.addEventListener("loadeddata", paint);
    film.addEventListener("seeked", paint);
    paint();

    /* Started here rather than with `autoplay`, so a visitor who asked for
       less motion gets the first frame and nothing that moves. */
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const follow = () => {
      if (calm.matches) film.pause();
      else film.play().catch(() => {});
    };
    follow();
    calm.addEventListener("change", follow);

    return () => {
      if (perFrame) film.cancelVideoFrameCallback(handle);
      film.removeEventListener("timeupdate", paint);
      film.removeEventListener("loadeddata", paint);
      film.removeEventListener("seeked", paint);
      calm.removeEventListener("change", follow);
    };
  }, []);

  return (
    <>
      <video
        ref={video}
        className={styles.film}
        src="/media/draft-home/hero.mp4"
        poster={POSTER}
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
        tabIndex={-1}
      />
      {children({ first, third })}
    </>
  );
}
