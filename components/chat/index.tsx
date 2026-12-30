"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { MAX_QUESTION } from "@/components/palette/askStream";
import Go from "./Go";
import { MicIcon, SendIcon, Tail } from "./icons";
import { MailRow, Untangling } from "./Said";
import { GREETING, type Where } from "./talk";
import { useAsk } from "./useAsk";
import styles from "./Chat.module.css";

type Props = {
  where: Where;
  /** Only the field, until somebody goes to it. The rest opens out from behind
      it, over the page, and the field does not move. */
  folded?: boolean;
  onBusy?: (busy: boolean) => void;
  onOpen?: (open: boolean) => void;
  onType?: () => void;
};

/**
 * The chat, for every page that has one. Figma 522:2197 and the Craft frame,
 * which draw the same card.
 *
 * What is said in it is not in here: there is one conversation, and it follows
 * whoever is having it from page to page. See talk.ts.
 */
export default function Chat({ where, folded, onBusy, onOpen, onType }: Props) {
  const { lines, busy, draft, setDraft, send, hearing, hear, canHear, field, log } = useAsk(where);
  const [went, setWent] = useState(false);
  const root = useRef<HTMLElement>(null);
  const open = !folded || went;
  const begun = lines.length > 0;

  useEffect(() => onOpen?.(open), [open, onOpen]);
  useEffect(() => onBusy?.(busy), [busy, onBusy]);

  /* A click and not a press, or a thumb scrolling the page would shut it. The
     email window hangs outside this and is still part of the conversation. */
  useEffect(() => {
    if (!folded || !went) return;
    const away = (e: MouseEvent) => {
      const at = e.target as Element;
      if (at.isConnected && !root.current?.contains(at) && !at.closest("[role=dialog]")) setWent(false);
    };
    document.addEventListener("click", away);
    return () => document.removeEventListener("click", away);
  }, [folded, went]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    send();
  };

  return (
    <section
      ref={root}
      className={`${styles.chat} ${folded ? styles.folded : styles.beside}`}
      data-chat=""
      data-open={open || undefined}
      data-begun={begun || undefined}
      aria-label="Ask me anything"
      onKeyDown={(e) => {
        if (e.key === "Escape" && folded) setWent(false);
      }}
    >
      <div className={styles.card} inert={!open}>
        <div
          ref={log}
          className={styles.log}
          data-lenis-prevent={open && begun ? "" : undefined}
          aria-live="polite"
          aria-busy={busy}
        >
          {!begun && <His>{paragraphs(GREETING[where])}</His>}
          {lines.map((line, i) =>
            line.by === "you" ? (
              <p key={i} className={styles.yours}>
                {line.text}
                <Tail className={styles.tail} />
              </p>
            ) : (
              <His key={i}>
                {paragraphs(line.text)}
                {line.mail && <MailRow className={styles.ways} button={styles.way} />}
                {line.go && <Go to={line.go} className={styles.ways} button={styles.way} />}
              </His>
            ),
          )}
          {busy && (
            <His>
              <span className="srOnly">Thinking</span>
              <Untangling className={styles.untangling} />
            </His>
          )}
        </div>
        <p className={styles.small} aria-hidden={!begun}>AI answers, only from what’s on this site.</p>
      </div>

      <form className={styles.composer} onSubmit={submit}>
        <input
          ref={field}
          value={draft}
          onFocus={() => setWent(true)}
          onClick={() => setWent(true)}
          onChange={(e) => {
            setDraft(e.target.value);
            setWent(true);
            onType?.();
          }}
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
            onClick={() => {
              setWent(true);
              hear();
            }}
            aria-label={hearing ? "Stop listening" : "Ask out loud"}
          >
            <MicIcon />
          </button>
        )}
        <button type="submit" className={styles.send} disabled={!draft.trim() || busy} aria-label="Send">
          <SendIcon />
        </button>
      </form>
    </section>
  );
}

const paragraphs = (text: string) => text.split("\n\n").map((p, i) => <p key={i}>{p}</p>);

function His({ children }: { children: ReactNode }) {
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
