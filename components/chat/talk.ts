import { MAX_QUESTION, readAsk } from "@/components/palette/askStream";
import { REMEMBERS, type Said, type Shown } from "./context";
import { placeOf, PLACES } from "./places";
import { here } from "./visit";

/**
 * The conversation. There is one, and it is had with a person and not with a
 * page: it goes with them from Work to Craft and back, and an answer that was
 * on its way still arrives.
 */
export type Where = "work" | "craft" | "about";
export type Line = {
  by: "him" | "you";
  text: string;
  /** Ends in "email me", so here is how. */
  mail?: boolean;
  /** Somewhere it offers to take them. See places.ts. */
  go?: string;
  /** Said on arriving at this page. */
  greets?: Where;
};
export type Talk = { readonly lines: readonly Line[]; readonly busy: boolean };

/** What he says first. A blank line is a new paragraph. */
export const GREETING: Record<Where, string> = {
  work: "Still scrolling huh, is there anything that I can help with?",
  craft:
    "Hey! Looks like you made it to my playground. Everything here is interactive, have fun exploring!\n\nOh and let me know if I can help you with something.",
  about: "So that’s me, more or less. Anything you’d still like to know?",
};

/** Said once each, on coming back from something big enough to have an opinion
    about. */
const REMARKS = {
  hoops: "Back already? Please tell me you won.",
  found: "Did you get past the lock? I’m not giving you any hints. Well, maybe one.",
  suturo: "That one is my own product, design and code. Ask me anything about it.",
  workspace: "So that’s my desk. Anything on it you want to ask about?",
} as const;
export type Remark = keyof typeof REMARKS;

/** Answers he has already written himself. */
const WRITTEN: Record<string, string> = {
  "i have a knotty problem": "My favourite kind. Send it over and I’ll start pulling.",
};

/** How long a question may go without a word back before he owns up. Longer than
 *  the service gives both of its tries, so this is only for a dead connection. */
const PATIENCE = 20_000;

const SORRY = {
  slow: "I’m taking too long over that one. Send it to me by email and you’ll get a proper answer.",
  offline: "I can’t answer in here right now, but I do read my email.",
  throttled: "That’s a lot of questions at once. Give me a minute, or send me an email.",
  failed: "That one didn’t come through. Try it again, or send me an email.",
  refused: "That’s not one I can answer here. Ask me about my work?",
};

const KEY = "sy-talk";
const KEPT = 40;
export const SILENCE: Talk = { lines: [], busy: false };
let talk: Talk | null = null;
const listeners = new Set<() => void>();

export function readTalk(): Talk {
  if (talk) return talk;
  talk = SILENCE;
  try {
    const kept = JSON.parse(sessionStorage.getItem(KEY) ?? "[]") as Line[];
    if (Array.isArray(kept) && kept.every((l) => typeof l?.text === "string")) talk = { lines: kept, busy: false };
  } catch {
    // Nothing kept, or nowhere to keep it.
  }
  return talk;
}

export function subscribeTalk(fn: () => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

function put(lines: readonly Line[], busy: boolean) {
  talk = { lines: lines.slice(-KEPT), busy };
  for (const fn of listeners) fn();
  if (busy) return;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(talk.lines));
  } catch {}
}

/** Somebody has arrived at this one in the middle of a conversation. */
export function greet(where: Where) {
  const { lines, busy } = readTalk();
  if (!lines.length || busy || lines.some((l) => l.greets === where)) return;
  put([...lines, { by: "him", text: GREETING[where], greets: where }], false);
}

/** The greeting is on the screen before it is in the conversation. */
const begin = (where: Where): readonly Line[] => {
  const { lines } = readTalk();
  return lines.length ? lines : [{ by: "him", text: GREETING[where], greets: where }];
};

/** Said unasked, so only where it can be seen being said. On a phone the chat
 *  is up at the top, and growing it would push the page about. */
export function remark(what: Remark) {
  const text = REMARKS[what];
  const box = document.querySelector("[data-chat]")?.getBoundingClientRect();
  if (!box || box.top < 0 || box.top > innerHeight * 0.8) return;
  const { lines, busy } = readTalk();
  if (busy || lines.some((l) => l.text === text)) return;
  put([...begin("craft"), { by: "him", text }], false);
}

export async function ask(raw: string, where: Where) {
  const question = raw.trim().slice(0, MAX_QUESTION);
  if (!question || readTalk().busy) return;
  const before = begin(where);
  put([...before, { by: "you", text: question }], true);

  const ctrl = new AbortController();
  let slow = false;
  const patience = window.setTimeout(() => {
    slow = true;
    ctrl.abort();
  }, PATIENCE);
  const say = (text: string, more: Partial<Line> = {}) =>
    put([...before, { by: "you", text: question }, { by: "him", text, ...more }], false);
  const sorry = (why: keyof typeof SORRY) => say(SORRY[why], { mail: why !== "refused" });

  try {
    const written = WRITTEN[question.toLowerCase().replace(/[.!?]+$/, "")];
    if (written) {
      await new Promise((r) => setTimeout(r, 1100));
      return say(written, { mail: true });
    }
    const said: Said[] = before.slice(-REMEMBERS).map(({ by, text }) => ({ by, text }));
    const res = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, page: "work", here: here(), said }),
      signal: ctrl.signal,
    });
    if (!res.ok) return sorry(res.status === 503 ? "offline" : res.status === 429 ? "throttled" : "failed");
    // It arrives all but whole, so it is said whole: see lib/gemini.ts.
    const read = readAsk(await res.text());
    if (read.refused && !read.text) return sorry("refused");
    if (read.failed || !read.text) return sorry("failed");
    const to = placeOf(read.sources);
    // No way there from right in front of it, unless there is more of it to open.
    const there = to && !PLACES[to]?.room && here().showing.includes(to as Shown);
    const go = there ? undefined : to;
    say(read.text, go === "email" ? { mail: true } : { go });
  } catch {
    sorry(slow ? "slow" : "failed");
  } finally {
    window.clearTimeout(patience);
  }
}
