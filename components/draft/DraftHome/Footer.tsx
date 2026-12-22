"use client";

import { useEffect, useRef, useState } from "react";
import { intro, linkedin } from "@/content/site";
import { copyToClipboard } from "@/lib/clipboard";
import page from "./DraftHome.module.css";
import styles from "./Footer.module.css";

/* The thread is drawn in this box and stretched to the footer's width. */
const W = 1376;
const H = 260;
const POINTS = 260;

/**
 * Where point `i` sits when the thread is in a knot, and when it is straight.
 *
 * The knot is a few turning circles of different sizes and speeds added up,
 * squeezed into the middle of the line, so that pulling both ends apart is a
 * thing the eye believes.
 */
function thread(k: number): string {
  let d = "";
  for (let i = 0; i <= POINTS; i++) {
    const t = i / POINTS;
    const env = Math.sin(Math.PI * t) ** 1.6;
    const a = t * Math.PI * 2;
    const kx = Math.sin(a * 5.2 + 0.4) * 190 + Math.sin(a * 8.7 + 2) * 90;
    const ky = Math.cos(a * 6.1 + 1.1) * 82 + Math.sin(a * 10.3) * 38;
    const mid = W * 0.6;
    const x = W * t * (1 - k * env) + (mid + kx) * k * env;
    const y = H / 2 + ky * k * env;
    d += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
}

export default function Footer() {
  const root = useRef<HTMLElement>(null);
  const path = useRef<SVGPathElement>(null);
  const [copied, setCopied] = useState(false);
  const [time, setTime] = useState<string | null>(null);

  /* The knot comes undone as the footer comes up. Tied to the scroll and not
     to a clock: you are the one pulling. */
  useEffect(() => {
    const el = root.current;
    const line = path.current;
    if (!el || !line) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let last = -1;
    const draw = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const seen = Math.min(1, Math.max(0, (innerHeight - box.top) / Math.min(box.height, innerHeight)));
      const pull = Math.min(1, Math.max(0, (seen - 0.35) / 0.6));
      const k = calm ? 0 : 1 - pull * pull * (3 - 2 * pull);
      if (Math.abs(k - last) < 0.002) return;
      last = k;
      line.setAttribute("d", thread(k));
    };
    const ask = () => {
      frame ||= requestAnimationFrame(draw);
    };
    draw();
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", ask);
      removeEventListener("resize", ask);
    };
  }, []);

  useEffect(() => {
    const clock = new Intl.DateTimeFormat("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "Asia/Kolkata",
    });
    const tick = () => setTime(clock.format(new Date()));
    const first = window.setTimeout(tick, 0);
    const every = window.setInterval(tick, 15_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(every);
    };
  }, []);

  const copy = async () => {
    if (!(await copyToClipboard(intro.email))) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <footer ref={root} className={styles.footer}>
      <h2 className={styles.ask}>Got a knotty problem?</h2>
      <p className={styles.answer}>I like pulling on those until they’re simple.</p>

      <svg className={styles.thread} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
        <path ref={path} d={thread(1)} vectorEffect="non-scaling-stroke" />
      </svg>

      <div className={styles.reach}>
        <a className={styles.mail} href={`mailto:${intro.email}`}>
          Send me an email
        </a>
        <button type="button" className={styles.copy} onClick={copy}>
          {copied ? "Copied" : "Copy address"}
        </button>
        {intro.availability && (
          <span className={styles.open}>
            <i />
            {intro.availability}
          </span>
        )}
      </div>

      <div className={`${page.dash} ${styles.rule}`} />
      <div className={styles.base}>
        <span>© 2026 Siddhant Yadav</span>
        <span className={styles.clock}>{time ? `${time} in India` : "India"}</span>
        <span className={styles.links}>
          <a href={linkedin.href} target="_blank" rel="noreferrer">
            LinkedIn
          </a>
          {intro.resumeHref && (
            <a href={intro.resumeHref} target="_blank" rel="noreferrer">
              Résumé
            </a>
          )}
          <button type="button" onClick={() => scrollTo({ top: 0, behavior: "smooth" })}>
            Back to top
          </button>
        </span>
      </div>
    </footer>
  );
}
