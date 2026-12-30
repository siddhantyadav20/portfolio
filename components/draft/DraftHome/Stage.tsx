"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Deed, Shown } from "@/components/chat/context";
import { did, showing } from "@/components/chat/visit";
import { SCROLL_PAUSE, SCROLL_RESUME } from "@/lib/viewTransition";
import { booting } from "./arrival";
import { CASES, type Case } from "./cases";
import Film from "./Film";
import { ArrowIcon } from "@/components/site/icons";
import Stats from "./Stats";
import look from "@/components/site/look.module.css";
import styles from "./Stage.module.css";

const N = CASES.length;
const OPEN_MS = 1000;
const EASE = "cubic-bezier(0.72, 0, 0.12, 1)";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * How far round a w by h box, as an angle from its middle, `f` of the way along
 * its edge is. A cone swept at a steady rate would race along the long sides
 * and crawl down the short ones.
 */
function sweep(f: number, w: number, h: number) {
  if (f <= 0) return 0;
  if (f >= 1) return 360;
  let d = f * 2 * (w + h);
  let x = -w / 2;
  let y = -h / 2;
  for (const [dx, dy, len] of [[1, 0, w], [0, 1, h], [-1, 0, w], [0, -1, h]] as const) {
    const go = Math.min(d, len);
    x += dx * go;
    y += dy * go;
    d -= go;
    if (d <= 0) break;
  }
  const deg = (Math.atan2(x, -y) - Math.atan2(-w / 2, h / 2)) * (180 / Math.PI);
  return (deg + 360) % 360;
}

/**
 * The case studies: one card that stays put while the page scrolls past it.
 *
 * Each study owns about a screen of scrolling. The scroll fills the border of
 * its thumbnail, and when the border is full that scroll has reached the next
 * study, which opens out of its own thumbnail. Scrolling back folds it away
 * into the same place. Arrows, keys and thumbnails move the page to the same
 * positions, so there is only ever one answer to "where am I".
 */
export default function Stage() {
  const track = useRef<HTMLElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const layers = useRef<(HTMLDivElement | null)[]>([]);
  const thumbs = useRef<(HTMLButtonElement | null)[]>([]);
  const mirror = useRef<HTMLCanvasElement>(null);

  /** Where the scroll is. */
  const [at, setAt] = useState(0);
  /** What the card is showing: `at`, less whatever is still opening. */
  const [shown, setShown] = useState(0);
  const [from, setFrom] = useState<number | null>(null);
  const [near, setNear] = useState(true);
  const [stats, setStats] = useState<"open" | "closing" | null>(null);

  const want = useRef(0);
  const now = useRef(0);
  const busy = useRef<Animation[]>([]);
  const nerds = useRef<number | null>(null);
  const place = useRef(0);

  /** The film, small, in its own thumbnail. */
  const copyFrame = useCallback((film: HTMLVideoElement) => {
    const canvas = mirror.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = devicePixelRatio || 1;
    const w = Math.round(canvas.clientWidth * dpr);
    const h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(film, 0, 0, w, h);
  }, []);

  const measure = useCallback(() => {
    const t = track.current;
    const c = card.current;
    if (!t || !c) return null;
    const top = parseFloat(getComputedStyle(c).top) || 0;
    const step = (t.offsetHeight - c.offsetHeight) / N;
    return { step, start: t.getBoundingClientRect().top + scrollY - top };
  }, []);

  /* One transition at a time, and it always finishes. If the scroll has moved
     on by then, the next goes straight to wherever it is now. */
  const advance = useCallback(() => {
    const a = now.current;
    const b = want.current;
    if (a === b || nerds.current !== null) return;
    if (busy.current.length) {
      for (const run of busy.current) run.updatePlaybackRate(2);
      return;
    }
    const box = card.current;
    const forward = b > a;
    // Forward, the new one opens over the old. Back, the old one folds away.
    const mover = forward ? b : a;
    const layer = layers.current[mover];
    const under = layers.current[forward ? a : b];
    const thumb = thumbs.current[mover];
    now.current = b;
    setFrom(a);
    setShown(b);
    const film = layer?.firstElementChild;
    const below = under?.firstElementChild;
    if (!box || !layer || !under || !thumb || !film || !below) return;

    layers.current.forEach((el, i) => {
      if (el) el.style.zIndex = i === mover ? "2" : el === under ? "1" : "0";
      if (el) el.style.visibility = i === a || i === b ? "visible" : "hidden";
    });

    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timing: KeyframeAnimationOptions = {
      duration: calm ? 220 : OPEN_MS,
      easing: calm ? "ease" : EASE,
      direction: forward ? "normal" : "reverse",
      fill: "both",
    };
    if (calm) {
      busy.current = [layer.animate({ opacity: [0, 1] }, timing)];
    } else {
      const c = box.getBoundingClientRect();
      const t = thumb.getBoundingClientRect();
      const s = Math.max(t.width / c.width, t.height / c.height);
      const dx = t.left + t.width / 2 - (c.left + c.width / 2);
      const dy = t.top + t.height / 2 - (c.top + c.height / 2);
      const round = parseFloat(getComputedStyle(thumb).borderTopLeftRadius) || 14;
      busy.current = [
        layer.animate(
          {
            clipPath: [
              `inset(${t.top - c.top}px ${c.right - t.right}px ${c.bottom - t.bottom}px ${t.left - c.left}px round ${round}px)`,
              `inset(0px 0px 0px 0px round ${round * 2}px)`,
            ],
          },
          timing,
        ),
        film.animate({ transform: [`translate(${dx}px, ${dy}px) scale(${s})`, "none"] }, timing),
        below.animate({ transform: ["none", "scale(1.08)"], filter: ["none", "brightness(0.45)"] }, timing),
      ];
    }
    void Promise.allSettled(busy.current.map((run) => run.finished)).then(() => {
      under.style.zIndex = forward ? "0" : "2";
      layers.current.forEach((el, i) => {
        if (el) el.style.visibility = i === b ? "visible" : "hidden";
      });
      for (const run of busy.current) run.cancel();
      busy.current = [];
      setFrom(null);
      advanceRef.current();
    });
  }, []);
  const advanceRef = useRef(advance);

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const m = measure();
      if (!m || m.step <= 0) return;
      const p = clamp((scrollY - m.start) / m.step, 0, N);
      place.current = p;
      const i = Math.min(N - 1, Math.floor(p + 0.0005));
      const thumb = thumbs.current[i];
      if (thumb) {
        const f = clamp(p - i, 0, 1);
        thumb.style.setProperty("--fill", `${sweep(f, thumb.offsetWidth, thumb.offsetHeight)}deg`);
      }
      if (nerds.current !== null && Math.abs(p - nerds.current) > 0.22) {
        setStats((s) => (s === "open" ? "closing" : s));
      }
      if (i !== want.current) {
        want.current = i;
        setAt(i);
        advance();
      }
    };
    const ask = () => {
      frame ||= requestAnimationFrame(read);
    };
    read();
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", ask);
      removeEventListener("resize", ask);
    };
  }, [advance, measure]);

  useEffect(() => {
    const el = card.current;
    if (!el) return;
    /* Once it is mostly gone off the top, the header's glass is lying across
       what is left of it, and a picture still moving under two panes of blur
       makes them flicker. So it holds still there. */
    const eye = new IntersectionObserver(
      ([e]) => setNear(e.isIntersecting && (e.boundingClientRect.top > 0 || e.intersectionRatio > 0.34)),
      { threshold: [0, 0.34, 0.35] },
    );
    eye.observe(el);
    return () => eye.disconnect();
  }, []);

  // Stopped at and not only gone past.
  useEffect(() => {
    if (!near) return;
    const t = window.setTimeout(() => did(`saw:${CASES[shown].id}` as Deed), 1500);
    return () => window.clearTimeout(t);
  }, [near, shown]);

  const go = useCallback(
    (i: number) => {
      const m = measure();
      if (!m || i < 0 || i >= N) return;
      const top = Math.ceil(m.start + i * m.step + (i ? 2 : 0));
      /* While the card is holding still there is nothing to see in the scroll
         itself, so the page goes there at once and the card does the moving.
         From above or below it, the page has to travel, and is seen to. */
      const held = scrollY >= m.start - 2 && scrollY <= m.start + N * m.step + 2;
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      dispatchEvent(new Event(SCROLL_PAUSE));
      scrollTo({ top, behavior: held || calm ? "instant" : "smooth" });
      dispatchEvent(new Event(SCROLL_RESUME));
    },
    [measure],
  );

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      if (booting() || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      if (e.target instanceof Element && e.target.closest("input, textarea, select, [contenteditable]")) return;
      const box = card.current?.getBoundingClientRect();
      if (!box || box.top > innerHeight * 0.75 || box.bottom < innerHeight * 0.25) return;
      e.preventDefault();
      go(want.current + (e.key === "ArrowRight" ? 1 : -1));
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [go]);

  const open = () => {
    if (busy.current.length || nerds.current !== null) return;
    nerds.current = place.current;
    setStats("open");
    did("nerds");
  };
  const close = useCallback(() => setStats((s) => (s ? "closing" : s)), []);
  const closed = useCallback(() => {
    nerds.current = null;
    setStats(null);
    advance();
  }, [advance]);
  /** What to take apart: the film, or its still if the film is not in yet. */
  const picture = useCallback(() => {
    const film = layers.current[now.current]?.firstElementChild;
    if (film instanceof HTMLVideoElement && film.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) return film;
    return thumbs.current[now.current]?.querySelector("img") ?? null;
  }, []);

  return (
    <section
      ref={track}
      className={styles.track}
      style={{ ["--n" as string]: N }}
      aria-label="Case studies"
    >
      <div ref={card} className={styles.card} data-stage="" {...showing(`case:${CASES[shown].id}` as Shown)} data-stats={stats ?? undefined}>
        {CASES.map((study, i) => (
          <div
            key={study.id}
            ref={(el) => {
              layers.current[i] = el;
            }}
            className={styles.layer}
            data-on={i === 0 || undefined}
          >
            <Film
              study={study}
              up={!stats && (i === shown || i === from)}
              live={near}
              onFrame={copyFrame}
            />
          </div>
        ))}
        <div className={styles.scrim} />

        {CASES.map((study, i) => (
          <Story
            key={study.id}
            study={study}
            state={i === shown ? "on" : i === from ? "leave" : "off"}
            back={from !== null && from > shown}
            muted={stats !== null}
            onStats={open}
          />
        ))}

        <div className={styles.reel} inert={stats !== null}>
          <div className={styles.thumbs}>
            {CASES.map((study, i) => (
              <button
                key={study.id}
                ref={(el) => {
                  thumbs.current[i] = el;
                }}
                type="button"
                className={`${styles.thumb} squircle`}
                style={{ ["--accent" as string]: study.accent }}
                aria-label={study.title}
                aria-current={i === at || undefined}
                onClick={() => go(i)}
              >
                <span className={styles.view}>
                  {/* Small, and the same file the card opens into, so the card
                      never opens onto a picture that has not arrived. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={study.still} alt="" className={styles.still} decoding="async" />
                  {study.film && <canvas ref={mirror} className={styles.still} />}
                </span>
              </button>
            ))}
          </div>
          <div className={styles.pager}>
            <span className={styles.dots} aria-hidden="true">
              {CASES.map((study, i) => (
                <i key={study.id} data-on={i === at || undefined} />
              ))}
            </span>
            <span className={`${look.glass} ${styles.arrows}`}>
              <button type="button" aria-label="Previous case study" disabled={at === 0} onClick={() => go(at - 1)}>
                <ArrowIcon className={`${styles.arrow} ${styles.prev}`} />
              </button>
              <button type="button" aria-label="Next case study" disabled={at === N - 1} onClick={() => go(at + 1)}>
                <ArrowIcon className={styles.arrow} />
              </button>
            </span>
          </div>
        </div>

        {stats && (
          <Stats
            study={CASES[shown]}
            picture={picture}
            closing={stats === "closing"}
            onClose={close}
            onClosed={closed}
          />
        )}
      </div>
    </section>
  );
}

function Story({
  study,
  state,
  back,
  muted,
  onStats,
}: {
  study: Case;
  state: "on" | "leave" | "off";
  back: boolean;
  muted: boolean;
  onStats: () => void;
}) {
  const { cta } = study;
  const face = (
    <>
      {cta.href && (
        <span
          className={`inkIcon ${styles.readIcon}`}
          style={{ ["--icon" as string]: `url(/icons/${cta.external ? "export" : "chat"}.svg)` }}
        />
      )}
      <span className={styles.readName}>{cta.label}</span>
    </>
  );
  return (
    <article
      className={styles.story}
      data-state={state}
      data-back={back || undefined}
      inert={state !== "on" || muted}
      aria-labelledby={`work-${study.id}`}
    >
      <div className={styles.row}>
        <ul className={styles.tags}>
          {study.tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
      </div>
      <div className={styles.row}>
        <h2 className={styles.title} id={`work-${study.id}`}>
          {study.title}
        </h2>
      </div>
      <p className={styles.blurb}>
        {study.blurb.map((line) => (
          <span key={line} className={styles.row}>
            <span>{line} </span>
          </span>
        ))}
      </p>
      <div className={styles.actions}>
        {cta.href === undefined ? (
          <span className={`${look.glass} ${styles.read} ${styles.soon}`}>{face}</span>
        ) : cta.external ? (
          <a
            href={cta.href}
            target="_blank"
            rel="noreferrer"
            className={`${look.glass} ${styles.read}`}
          >
            {face}
          </a>
        ) : (
          <Link href={cta.href} className={`${look.glass} ${styles.read}`}>
            {face}
          </Link>
        )}
        <button type="button" className={styles.stats} onClick={onStats}>
          Stats for Nerds
        </button>
      </div>
    </article>
  );
}
