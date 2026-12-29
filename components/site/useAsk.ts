"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MAX_QUESTION, readAsk } from "@/components/palette/askStream";
import { useMounted } from "@/lib/clientValue";

export type Line = { by: "him" | "you"; text: string; mail?: boolean };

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
 * "Ask me anything", without the box it is in: what has been said, what is
 * being typed or spoken, and the asking.
 *
 * Answered by the same service as the search bar on the rest of the site: from
 * what is written here, and nothing else. `scripted` is for the questions he
 * has already answered himself.
 */
export function useAsk({
  onBusy,
  scripted,
}: {
  onBusy?: (busy: boolean) => void;
  scripted?: Readonly<Record<string, string>>;
} = {}) {
  const [lines, setLines] = useState<Line[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [hearing, setHearing] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);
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

  const ask = useCallback(
    async (raw: string) => {
      const question = raw.trim().slice(0, MAX_QUESTION);
      if (!question || going.current) return;
      const ctrl = new AbortController();
      going.current = ctrl;
      setDraft("");
      setLines((l) => [...l, { by: "you", text: question }]);
      setBusy(true);
      onBusy?.(true);

      let begun = false;
      let slow = false;
      const patience = window.setTimeout(() => {
        slow = true;
        ctrl.abort();
      }, PATIENCE);
      const say = (text: string, mail = false) => {
        setBusy(false);
        onBusy?.(false);
        const line: Line = { by: "him", text, mail };
        const first = !begun;
        begun = true;
        setLines((l) => (first ? [...l, line] : [...l.slice(0, -1), line]));
      };

      try {
        const known = scripted?.[question];
        if (known) {
          await new Promise((r) => setTimeout(r, 1100));
          if (!ctrl.signal.aborted) say(known, true);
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
    [onBusy, scripted],
  );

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
    l.start();
  };

  return {
    lines,
    draft,
    setDraft,
    busy,
    ask,
    hearing,
    hear,
    field,
    log,
    canHear,
    /** One button at a time: the microphone until there is something to send. */
    listens: canHear && (hearing || !draft.trim()),
  };
}
