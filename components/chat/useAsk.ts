"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useMounted } from "@/lib/clientValue";
import { ask, greet, readTalk, SILENCE, subscribeTalk, type Where } from "./talk";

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

const silence = () => SILENCE;

/** The conversation, and what is being typed or spoken into it here. */
export function useAsk(where: Where) {
  const { lines, busy } = useSyncExternalStore(subscribeTalk, readTalk, silence);
  const [draft, setDraft] = useState("");
  const [hearing, setHearing] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const ear = useRef<Listener | null>(null);
  const canHear = useMounted() && Boolean(listener());

  useEffect(() => greet(where), [where]);
  useEffect(() => () => ear.current?.stop(), []);
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight, behavior: "smooth" });
  }, [lines, busy]);

  const send = () => {
    if (busy || !draft.trim()) return;
    ear.current?.stop();
    setDraft("");
    void ask(draft, where);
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
    l.start();
  };

  return { lines, busy, draft, setDraft, send, hearing, hear, canHear, field, log };
}
