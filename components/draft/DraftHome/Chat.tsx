"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { MAX_QUESTION } from "@/components/palette/askStream";
import { MailRow, Untangling } from "@/components/site/Said";
import { useAsk } from "@/components/site/useAsk";
import styles from "./Footer.module.css";

const KNOTTY = "I have a knotty problem";
const SCRIPTED = { [KNOTTY]: "My favourite kind. Send it over and I’ll start pulling." };
const OPENERS = [KNOTTY, "What are you best at?", "What did you do at WIN?"];

/**
 * His "Ask me anything", answered by the same service as the search bar on the
 * rest of the site: from what is written here, and nothing else.
 *
 * At rest it is one field. Going to it opens the conversation upwards, over
 * space that is there anyway, so the field never moves and neither does the
 * page. Leaving puts it away with everything said still in it.
 *
 * `onBusy` is how the line outside finds out there is something to untangle, and
 * `onType` how whoever is standing on it finds out about every key.
 */
export default function Chat({
  onBusy,
  onOpen,
  onType,
}: {
  onBusy: (busy: boolean) => void;
  onOpen: (open: boolean) => void;
  onType: () => void;
}) {
  const { lines, draft, setDraft, busy, ask, hearing, hear, field, log, listens } = useAsk({ onBusy, scripted: SCRIPTED });
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLElement>(null);

  useEffect(() => onOpen(open), [open, onOpen]);

  /* A click and not a press, or a thumb scrolling the page would shut it. The
     email window hangs outside this and is still part of the conversation. */
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => {
      const at = e.target as Element;
      if (at.isConnected && !root.current?.contains(at) && !at.closest("[role=dialog]")) setOpen(false);
    };
    document.addEventListener("click", away);
    return () => document.removeEventListener("click", away);
  }, [open]);

  const send = (e: FormEvent) => {
    e.preventDefault();
    void ask(draft);
  };

  return (
    <section
      ref={root}
      className={styles.chat}
      data-open={open || undefined}
      aria-label="Ask me anything"
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      <form className={styles.composer} onSubmit={send}>
        <input
          ref={field}
          value={draft}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(e) => {
            setDraft(e.target.value);
            setOpen(true);
            onType();
          }}
          maxLength={MAX_QUESTION}
          placeholder={hearing ? "Listening…" : "Ask me anything…"}
          aria-label="Ask me anything"
          autoComplete="off"
          enterKeyHint="send"
        />
        {listens ? (
          <button type="button" className={styles.mic} data-on={hearing || undefined} onClick={() => {
            setOpen(true);
            hear();
          }} aria-label={hearing ? "Stop listening" : "Ask out loud"}>
            <span className="inkIcon" style={{ ["--icon" as string]: "url(/icons/mic.svg)" }} />
          </button>
        ) : (
          <button type="submit" className={styles.send} disabled={!draft.trim() || busy} aria-label="Send">
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M2.500 4V6.500C2.500 8.200 3.600 9 5.200 9H13M9.800 5.600 13.200 9 9.800 12.400" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
      </form>

      <div className={styles.talk} inert={!open}>
        <div ref={log} className={styles.log} data-lenis-prevent={open && lines.length > 1 ? "" : undefined} aria-live="polite" aria-busy={busy}>
          <Said>Still scrolling huh, is there anything that I can help with?</Said>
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
              <span className={styles.srOnly}>Thinking</span>
              <Untangling className={styles.untangling} />
            </Said>
          )}
        </div>

        {lines.length === 0 && (
          <div className={styles.openers}>
            {OPENERS.map((q) => (
              <button key={q} type="button" onClick={() => void ask(q)}>{q}</button>
            ))}
          </div>
        )}
        <p className={styles.small}>AI answers, only from what’s on this site.</p>
      </div>
    </section>
  );
}

function Said({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.his}>
      <Image src="/media/draft-home/about.jpg" alt="" width={36} height={36} unoptimized className={styles.avatar} />
      <div className={styles.bubble}>{children}</div>
    </div>
  );
}
