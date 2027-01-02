"use client";

import { useCallback, useRef, useState } from "react";
import { intro, linkedin } from "@/content/site";
import Chat from "@/components/chat";
import type { Where } from "@/components/chat/talk";
import { showing } from "@/components/chat/visit";
import CtaPill from "@/components/primitives/CtaPill";
import { externalLinkProps } from "@/lib/externalLink";
import { useMail } from "@/components/site/Mail";
import Walker, { type Cues } from "./Walker";
import styles from "./Footer.module.css";

/**
 * A question, somebody trying to keep his balance over it, and the ways to
 * help. The menu is pinned on screen the whole time, so nothing in here says
 * again what is already being said up there.
 */
export default function Footer({ where = "work" }: { where?: Where }) {
  const cues = useRef<Cues>({ busy: false, open: false, keys: 0 });
  const mail = useMail();
  const [talking, setTalking] = useState(false);

  const onBusy = useCallback((busy: boolean) => {
    cues.current.busy = busy;
  }, []);
  const onOpen = useCallback((open: boolean) => {
    cues.current.open = open;
    setTalking(open);
  }, []);
  const onType = useCallback(() => {
    cues.current.keys++;
  }, []);

  return (
    <footer className={styles.footer} data-talking={talking || undefined} {...showing("end")}>
      <h2 className={styles.question}>Got a knotty problem?</h2>
      <Walker cues={cues} />
      <div className={styles.base}>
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
        </div>
        <div className={styles.asks}>
          <Chat where={where} folded onBusy={onBusy} onOpen={onOpen} onType={onType} />
        </div>
      </div>
      <p className={styles.credit}>
        <span>Thanks for stopping by!</span> <span>© 2026 - Coded by me and Claude</span>
      </p>
    </footer>
  );
}

function Ink({ name }: { name: string }) {
  return <span className="inkIcon" style={{ ["--icon" as string]: `url(/icons/${name}.svg)` }} />;
}
