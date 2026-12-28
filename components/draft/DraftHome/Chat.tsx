"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { MAX_QUESTION, readAsk } from "@/components/palette/askStream";
import { intro } from "@/content/site";
import { useMounted } from "@/lib/clientValue";
import { copyToClipboard } from "@/lib/clipboard";
import { useMail } from "@/components/site/Mail";
import { thread } from "./thread";
import styles from "./Footer.module.css";

type Line = { by: "him" | "you"; text: string; mail?: boolean };

const KNOTTY = "I have a knotty problem";
const OPENERS = [KNOTTY, "What are you best at?", "What did you do at WIN?"];

/** How long a question may go without a word back before he owns up. Longer than
 *  the service gives both of its tries, so this is only for a dead connection. */
const PATIENCE = 20_000;

const SAID = {
  slow: "I’m taking too long over that one. Send it to me by email and you’ll get a proper answer.",
  offline: "I can’t answer in here right now, but I do read my email.",
  throttled: "That’s a lot of questions at once. Give me a minute, or send me an email.",
  failed: "That one didn’t come through. Try it again, or send me an email.",
  refused: "That’s not one I can answer here. Ask me about my work?",
};

/** Not in TypeScript's DOM library yet; only what is used. */
type Listener = {
  lang: string;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
};
const listener = () =>
  (window as unknown as Record<string, (new () => Listener) | undefined>).SpeechRecognition ??
  (window as unknown as Record<string, (new () => Listener) | undefined>).webkitSpeechRecognition;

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
  const [lines, setLines] = useState<Line[]>([]);
  const [draft, setDraft] = useState("");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [hearing, setHearing] = useState(false);
  const [copied, setCopied] = useState(false);
  const root = useRef<HTMLElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const going = useRef<AbortController | null>(null);
  const ear = useRef<Listener | null>(null);
  const canHear = useMounted() && Boolean(listener());

  useEffect(
    () => () => {
      going.current?.abort();
      ear.current?.stop();
    },
    [],
  );
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight, behavior: "smooth" });
  }, [lines, busy]);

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

  const ask = useCallback(
    async (raw: string) => {
      const question = raw.trim().slice(0, MAX_QUESTION);
      if (!question || going.current) return;
      const ctrl = new AbortController();
      going.current = ctrl;
      setDraft("");
      setLines((l) => [...l, { by: "you", text: question }]);
      setBusy(true);
      onBusy(true);

      let begun = false;
      let slow = false;
      const patience = window.setTimeout(() => {
        slow = true;
        ctrl.abort();
      }, PATIENCE);
      const say = (text: string, mail = false) => {
        setBusy(false);
        onBusy(false);
        const line: Line = { by: "him", text, mail };
        const first = !begun;
        begun = true;
        setLines((l) => (first ? [...l, line] : [...l.slice(0, -1), line]));
      };

      try {
        if (question === KNOTTY) {
          await new Promise((r) => setTimeout(r, 1100));
          if (!ctrl.signal.aborted) say("My favourite kind. Send it over and I’ll start pulling.", true);
          return;
        }
        const res = await fetch("/api/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question, page: "work" }),
          signal: ctrl.signal,
        });
        if (!res.ok || !res.body) {
          say(res.status === 503 ? SAID.offline : res.status === 429 ? SAID.throttled : SAID.failed, true);
          return;
        }
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let stream = "";
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          stream += decoder.decode(value, { stream: true });
          const read = readAsk(stream);
          if (!read.text) continue;
          window.clearTimeout(patience);
          say(read.text);
        }
        const read = readAsk(stream);
        if (read.refused && !read.text) say(SAID.refused);
        else if (read.failed || !read.text) say(SAID.failed, true);
      } catch {
        if (slow) say(SAID.slow, true);
        else if (!ctrl.signal.aborted) say(SAID.failed, true);
      } finally {
        window.clearTimeout(patience);
        if (going.current === ctrl) going.current = null;
      }
    },
    [onBusy],
  );

  const send = (e: FormEvent) => {
    e.preventDefault();
    void ask(draft);
  };

  const hear = () => {
    if (ear.current) return ear.current.stop();
    const Ear = listener();
    if (!Ear) return;
    const l = new Ear();
    ear.current = l;
    l.lang = "en-IN";
    l.interimResults = true;
    l.onresult = (e) => setDraft(Array.from(e.results, (r) => r[0].transcript).join(""));
    l.onend = () => {
      ear.current = null;
      setHearing(false);
      field.current?.focus({ preventScroll: true });
    };
    setHearing(true);
    setOpen(true);
    l.start();
  };

  const copy = async () => {
    if (!(await copyToClipboard(intro.email))) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  /* One button at a time: the microphone until there is something to send. */
  const listens = canHear && (hearing || !draft.trim());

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
          <button type="button" className={styles.mic} data-on={hearing || undefined} onClick={hear} aria-label={hearing ? "Stop listening" : "Ask out loud"}>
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
                {line.mail && (
                  <span className={styles.mailRow}>
                    <MailButton />
                    <button type="button" onClick={copy}>{copied ? "Copied" : "Copy address"}</button>
                  </span>
                )}
              </Said>
            ),
          )}
          {busy && (
            <Said>
              <span className={styles.srOnly}>Thinking</span>
              <Untangling />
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

function MailButton() {
  const mail = useMail();
  return (
    <button {...mail.button} className={styles.mailNow}>{mail.label}</button>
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

/** Thinking, as a small piece of the same thread being worked at. */
function Untangling() {
  const path = useRef<SVGPathElement>(null);
  useEffect(() => {
    let frame = 0;
    const from = performance.now();
    const draw = (now: number) => {
      const t = (now - from) / 1000;
      path.current?.setAttribute("d", thread(0.62 + 0.3 * Math.cos(t * 2.6), t * 1.3, 90));
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <svg className={styles.untangling} viewBox="180 -10 1016 280" aria-hidden="true">
      <path ref={path} d={thread(0.9, 0, 90)} />
    </svg>
  );
}
