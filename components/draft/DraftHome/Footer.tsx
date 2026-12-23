"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { intro, linkedin } from "@/content/site";
import CtaPill from "@/components/primitives/CtaPill";
import { externalLinkProps } from "@/lib/externalLink";
import Chat from "./Chat";
import { useMail } from "./Mail";
import { H, thread, W } from "./thread";
import styles from "./Footer.module.css";

/**
 * A question, somebody to put it to, and thanks for coming.
 *
 * The thread runs from the question to the chat, which is where it gets
 * answered. It arrives in a knot, comes undone as you scroll, and goes back
 * into one for as long as a question is being thought about.
 */
export default function Footer() {
  const root = useRef<HTMLElement>(null);
  const path = useRef<SVGPathElement>(null);
  const busy = useRef(false);
  const wake = useRef(() => {});
  const mail = useMail();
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
      const seen = innerHeight - box.top;
      /* How far up it will ever get, so that it is always undone by the end
         of the page and never a little before it can be seen. */
      const most = document.documentElement.scrollHeight - (box.top + scrollY);
      const from = Math.min(box.height * 0.8, most * 0.4);
      const to = Math.min(most * 0.97, innerHeight * 0.75);
      const pull = Math.min(1, Math.max(0, (seen - from) / (to - from)));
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
        <div className={styles.question}>
          <h2>Got a knotty problem?</h2>
          <p>I like pulling on those until they’re simple.</p>
          <div className={styles.reach}>
            <CtaPill {...mail.button} icon={<Ink name="chat" />}>{mail.label}</CtaPill>
            {intro.resumeHref && (
              <CtaPill as="a" href={intro.resumeHref} target="_blank" rel="noreferrer" icon={<Ink name="note" />}>
                Résumé
              </CtaPill>
            )}
            <a className={`liquid ${styles.disc}`} data-press="" href={linkedin.href} {...externalLinkProps(linkedin.href)} aria-label="LinkedIn">
              <Ink name="linkedin" />
            </a>
            {intro.availability && <span className={styles.open}><i />{intro.availability}</span>}
          </div>
        </div>

        <svg className={styles.thread} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
          <path ref={path} d={thread(1)} vectorEffect="non-scaling-stroke" />
        </svg>

        <Chat onBusy={onBusy} />

        <div className={styles.thanks}>
          <h3>Thanks for stopping by!</h3>
          <p>
            Visit <Link className={styles.craft} href="/canvas">Craft</Link> if you wanna see my live creations and little
            experiments
          </p>
          <p>
            Visit <Link className={styles.aboutLink} href="/">About</Link> if you wanna know more about me and my journey in
            design
          </p>
        </div>
      </div>

      <div className={styles.base}>
        <span>© 2026 - Coded by me and Claude</span>
        <span>{time ? `${time} in India` : "India"}</span>
        <button type="button" onClick={() => scrollTo({ top: 0, behavior: "smooth" })}>Back to top</button>
      </div>
    </footer>
  );
}

function Ink({ name }: { name: string }) {
  return <span className="inkIcon" style={{ ["--icon" as string]: `url(/icons/${name}.svg)` }} />;
}
