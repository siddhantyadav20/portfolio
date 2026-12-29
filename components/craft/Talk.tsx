"use client";

import Image from "next/image";
import type { FormEvent, ReactNode } from "react";
import { MAX_QUESTION } from "@/components/palette/askStream";
import { MailRow, Untangling } from "@/components/site/Said";
import { useAsk } from "@/components/site/useAsk";
import { MicIcon, SendIcon, Tail } from "./icons";
import styles from "./Talk.module.css";

/** The same conversation as the homepage's footer, here from the start. */
export default function Talk() {
  const { lines, draft, setDraft, busy, ask, hearing, hear, canHear, field, log } = useAsk();
  const begun = lines.length > 0;

  const send = (e: FormEvent) => {
    e.preventDefault();
    void ask(draft);
  };

  return (
    <section className={styles.panel} data-begun={begun || undefined} aria-label="Ask me anything">
      <div
        ref={log}
        className={styles.log}
        data-lenis-prevent={begun ? "" : undefined}
        aria-live="polite"
        aria-busy={busy}
      >
        <Said>
          <p>Hey! Looks like you made it to my playground. Everything here is interactive, have fun exploring!</p>
          <p>Oh and let me know if I can help you with something.</p>
        </Said>
        {lines.map((line, i) =>
          line.by === "you" ? (
            <p key={i} className={styles.yours}>{line.text}</p>
          ) : (
            <Said key={i}>
              {line.text}
              {line.mail && <MailRow className={styles.mailRow} button={styles.mailNow} />}
            </Said>
          ),
        )}
        {busy && (
          <Said>
            <span className="srOnly">Thinking</span>
            <Untangling className={styles.untangling} />
          </Said>
        )}
      </div>

      <form className={styles.composer} onSubmit={send}>
        <input
          ref={field}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={MAX_QUESTION}
          placeholder={hearing ? "Listening..." : "Ask me anything..."}
          aria-label="Ask me anything"
          autoComplete="off"
          enterKeyHint="send"
        />
        {canHear && (
          <button
            type="button"
            className={styles.mic}
            data-on={hearing || undefined}
            onClick={hear}
            aria-label={hearing ? "Stop listening" : "Ask out loud"}
          >
            <MicIcon />
          </button>
        )}
        <button type="submit" className={styles.send} disabled={!draft.trim() || busy} aria-label="Send">
          <SendIcon />
        </button>
      </form>
      <p className={styles.small} aria-hidden={!begun}>AI answers, only from what’s on this site.</p>
    </section>
  );
}

function Said({ children }: { children: ReactNode }) {
  return (
    <div className={styles.his}>
      <Image src="/media/draft-home/about.jpg" alt="" width={40} height={40} unoptimized className={styles.face} />
      <div className={styles.bubble}>
        {children}
        <Tail className={styles.tail} />
      </div>
    </div>
  );
}
