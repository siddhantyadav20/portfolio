"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { intro, linkedin } from "@/content/site";
import Chat from "./Chat";
import { H, thread, W } from "./thread";
import styles from "./Footer.module.css";

/**
 * Thanks, two places to go next, and somebody to talk to.
 *
 * The thread runs in from the edge of the page to the chat. It arrives in a
 * knot, comes undone as you scroll, and goes back into one for as long as a
 * question is being thought about.
 */
export default function Footer() {
  const root = useRef<HTMLElement>(null);
  const path = useRef<SVGPathElement>(null);
  const busy = useRef(false);
  const wake = useRef(() => {});
  const [time, setTime] = useState<string | null>(null);

  useEffect(() => {
    const el = root.current;
    const line = path.current;
    if (!el || !line) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let before = 0;
    let k = -1;
    let speed = 0;
    let phase = 0;
    let drawn = "";
    /** Undone by the scroll and not by a clock: you are the one pulling. */
    const pulled = () => {
      const box = line.ownerSVGElement!.getBoundingClientRect();
      const seen = (innerHeight - box.top) / innerHeight;
      const pull = Math.min(1, Math.max(0, (seen - 0.12) / 0.55));
      return 1 - pull * pull * (3 - 2 * pull);
    };
    const draw = (now: number) => {
      frame = 0;
      const dt = Math.min(0.032, before ? (now - before) / 1000 : 0.016);
      before = now;
      const goal = calm ? 0 : Math.max(busy.current ? 0.8 : 0, pulled());
      if (k < 0) k = goal;
      // A spring, so that it is pulled tight and not faded straight.
      speed += ((goal - k) * 120 - speed * 17) * dt;
      k += speed * dt;
      if (busy.current && !calm) phase += dt * 1.1;
      const still = !busy.current && Math.abs(goal - k) < 0.001 && Math.abs(speed) < 0.01;
      if (still) {
        k = goal;
        speed = 0;
        before = 0;
      }
      const d = thread(Math.max(0, k), phase);
      if (d !== drawn) line.setAttribute("d", (drawn = d));
      if (!still) frame = requestAnimationFrame(draw);
    };
    const ask = () => {
      frame ||= requestAnimationFrame(draw);
    };
    wake.current = ask;
    /* Only listening while there is a thread to see. */
    let on = false;
    const watch = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting === on) return;
        on = e.isIntersecting;
        if (on) addEventListener("scroll", ask, { passive: true });
        else removeEventListener("scroll", ask);
        ask();
      },
      { rootMargin: "20%" },
    );
    watch.observe(el);
    addEventListener("resize", ask);
    ask();
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
      removeEventListener("scroll", ask);
      removeEventListener("resize", ask);
    };
  }, []);

  const onBusy = useCallback((now: boolean) => {
    busy.current = now;
    wake.current();
  }, []);

  useEffect(() => {
    const clock = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
    const tick = () => setTime(clock.format(new Date()));
    const first = window.setTimeout(tick, 0);
    const every = window.setInterval(tick, 15_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(every);
    };
  }, []);

  return (
    <footer ref={root} className={styles.footer}>
      <div className={styles.columns}>
        <svg className={styles.thread} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
          <path ref={path} d={thread(1)} vectorEffect="non-scaling-stroke" />
        </svg>

        <div className={styles.words}>
          <h2 className={styles.thanks}>Thanks for stopping by!</h2>
          <p>
            Visit <Link className={styles.craft} href="/canvas">Craft</Link> if you wanna see my live creations and little
            experiments
          </p>
          <p>
            Visit <Link className={styles.aboutLink} href="/">About</Link> if you wanna know more about me and my journey in
            design
          </p>
          <div className={styles.reach}>
            <a className={styles.round} href={linkedin.href} target="_blank" rel="noreferrer" aria-label="LinkedIn">
              <span className="inkIcon" style={{ ["--icon" as string]: "url(/icons/linkedin.svg)" }} />
            </a>
            <a className={styles.round} href={`mailto:${intro.email}`} aria-label="Send me an email">
              <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M3.600 3.200H12.400C13.600 3.200 14.400 4 14.400 5.200V10.800C14.400 12 13.600 12.800 12.400 12.800H3.600C2.400 12.800 1.600 12 1.600 10.800V5.200C1.600 4 2.400 3.200 3.600 3.200ZM4.200 6 7 8.100C7.600 8.550 8.400 8.550 9 8.100L11.800 6" stroke="currentColor" strokeWidth="1.300" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
            {intro.resumeHref && (
              <a className={styles.cv} href={intro.resumeHref} target="_blank" rel="noreferrer">Résumé</a>
            )}
            {intro.availability && <span className={styles.open}><i />{intro.availability}</span>}
          </div>
        </div>

        <Chat onBusy={onBusy} />
      </div>

      <div className={styles.base}>
        <span>© 2026 - Coded by me and Claude</span>
        <span>{time ? `${time} in India` : "India"}</span>
        <button type="button" onClick={() => scrollTo({ top: 0, behavior: "smooth" })}>Back to top</button>
      </div>
    </footer>
  );
}
