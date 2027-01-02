/**
 * What the chat is told about whoever is asking: which page they are on, what
 * is on their screen, and what they have done here so far.
 *
 * Only ever as ids and numbers. A visitor writes their own question, but the
 * sentences that describe them are the server's (lib/visitor.ts), so nothing
 * sent from a browser can put words in the prompt.
 */

/** The cards on Craft. Each is also the card's id, so it can be linked to. */
export const THINGS = [
  "workspace",
  "logo",
  "hoops",
  "found",
  "mini-me",
  "suturo",
  "knot",
] as const;
export type Thing = (typeof THINGS)[number];

/** Everything that can be said to be on the screen. */
export const SHOWN = [
  ...THINGS,
  "top",
  "case:winspect",
  "case:winconnect",
  "case:suturo",
  "case:hoops",
  "chapter:university",
  "chapter:likeminds",
  "chapter:mistry",
  "chapter:win",
  "powers",
  "off",
  "end",
] as const;
export type Shown = (typeof SHOWN)[number];

/** What somebody can have done. The number is how many times, unless
    lib/visitor.ts says otherwise. */
export const DEEDS = [
  "saw:winspect",
  "saw:winconnect",
  "saw:suturo",
  "saw:hoops",
  "nerds",
  /** How far down it they got, of 100. */
  "read:inspection-photos",
  "read:search",
  "read:design-system",
  "workspace-moved",
  "workspace-opened",
  "logo-bent",
  "hoops-shots",
  "hoops-made",
  "hoops-opened",
  "found-out",
  "found-opened",
  "me-spun",
  "me-tricks",
  "me-points",
  /** The last rank it was left on. */
  "suturo-rank",
  "suturo-opened",
  /** Which brief was under it, counting from one. */
  "scratched",
  "knot-out",
  "string-played",
  "head-opened",
  /** How many of the four chapters of About they have been to. */
  "journey",
] as const;
export type Deed = (typeof DEEDS)[number];

export const PAGES = ["work", "craft", "about", "study"] as const;
export type Page = (typeof PAGES)[number];

export type Here = {
  page: Page;
  dark: boolean;
  /** The biggest on the screen first. */
  showing: Shown[];
  /** In the order they were last done. */
  deeds: [Deed, number][];
};

export type Said = { by: "him" | "you"; text: string };

/** How much of the conversation goes along with a question. */
export const REMEMBERS = 8;
const LONGEST = 600;
const MOST = 1_000_000;

const whole = (n: unknown) =>
  typeof n === "number" && Number.isFinite(n) ? Math.min(MOST, Math.max(0, Math.round(n))) : 0;
const oneOf = <T extends string>(all: readonly T[], v: unknown): v is T => (all as readonly unknown[]).includes(v);

/** Null for anything that is not from this site's own chat. */
export function readHere(v: unknown): Here | null {
  if (!v || typeof v !== "object") return null;
  const it = v as Record<string, unknown>;
  if (!oneOf(PAGES, it.page)) return null;
  const deeds = new Map<Deed, number>();
  for (const d of Array.isArray(it.deeds) ? it.deeds.slice(0, 60) : []) {
    if (Array.isArray(d) && oneOf(DEEDS, d[0])) deeds.set(d[0], whole(d[1]));
  }
  const showing = Array.isArray(it.showing) ? it.showing.filter((s): s is Shown => oneOf(SHOWN, s)) : [];
  return {
    page: it.page,
    dark: it.dark === true,
    showing: [...new Set(showing)].slice(0, 4),
    deeds: [...deeds],
  };
}

export function readSaid(v: unknown): Said[] {
  if (!Array.isArray(v)) return [];
  return v.slice(-REMEMBERS).flatMap((l: unknown): Said[] => {
    if (!l || typeof l !== "object") return [];
    const { by, text } = l as Record<string, unknown>;
    if ((by !== "him" && by !== "you") || typeof text !== "string" || !text.trim()) return [];
    return [{ by, text: text.trim().slice(0, LONGEST) }];
  });
}
