import "server-only";

import type { Deed, Here, Said, Shown } from "@/components/chat/context";
import { CASES } from "@/components/draft/DraftHome/cases";
import { CHAPTERS } from "@/components/about/story";
import { briefs } from "@/content/canvas";
import { getStudy } from "@/content/work";

/* ===========================================================================
   Who is asking, in words.

   The browser sends ids and numbers (components/chat/context.ts) and every
   sentence about them is written here, so nothing in a request can put words
   in the prompt as if the site had said them. It goes in with the question and
   never in the system prompt, which has to be the same every time to be cached.
   =========================================================================== */

const THING: Partial<Record<Shown, string>> = {
  workspace: "the WorkSpace card (the canvas)",
  logo: "the logo that can be bent",
  hoops: "the Hoops card",
  found: "the Found card, the envelope with a phone in it",
  "mini-me": "Mini me, the 3D figure",
  suturo: "the Suturo card, with ranks along a line",
  knot: "the knotted line",
};

const showing = (what: Shown): string => {
  if (what === "top") return "the top of the page, with the introduction";
  if (what === "end") return "the end of the page: “Got a knotty problem?”, with the 3D figure of him balancing on a line";
  if (what === "powers") return "“How I work” on About, three things he is good at";
  if (what === "off") return "“Out of office” on About, with his photos, his fantasy football and what he is listening to";
  const chapter = CHAPTERS.find((it) => `chapter:${it.id}` === what);
  if (chapter) return `the ${chapter.place} chapter on About, with the 3D figure of him dressed for it`;
  const c = CASES.find((it) => `case:${it.id}` === what);
  return c ? `the ${c.title} slide` : THING[what]!;
};

const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);
const read = (slug: string) => (n: number) =>
  `${n >= 85 ? "read to the end of" : n >= 15 ? `got ${n}% of the way down` : "opened"} the “${getStudy(slug)?.title ?? slug}” case study`;
const slide = (id: string) => () => `stopped at the ${CASES.find((c) => c.id === id)?.title ?? id} slide on Work`;

const DEED: Record<Deed, (n: number, all: ReadonlyMap<Deed, number>) => string> = {
  "saw:winspect": slide("winspect"),
  "saw:winconnect": slide("winconnect"),
  "saw:suturo": slide("suturo"),
  "saw:hoops": slide("hoops"),
  nerds: () => "opened Stats for nerds on a slide",
  "read:inspection-photos": read("inspection-photos"),
  "read:search": read("search"),
  "read:design-system": read("design-system"),
  "workspace-moved": () => "pushed the small canvas around",
  "workspace-opened": () => "opened the whole canvas",
  "logo-bent": (n) => `bent the logo ${times(n)}`,
  "hoops-shots": (n, all) => {
    const made = Math.min(n, all.get("hoops-made") ?? 0);
    return `took ${n === 1 ? "one shot" : `${n} shots`} on the Hoops card and made ${made === 0 ? "none" : made}`;
  },
  // Said with the shots.
  "hoops-made": () => "",
  "hoops-opened": () => "opened the whole Hoops game",
  "found-out": () => "pulled the phone out of Found’s envelope",
  "found-opened": () => "opened Found and had the phone in their hands",
  "me-spun": () => "spun Mini me round",
  "me-tricks": (n) => `got ${n === 1 ? "a trick" : `${n} tricks`} out of Mini me`,
  "me-points": () => "looked at the points Mini me is made of",
  "suturo-rank": (n) => `moved the Suturo card’s rank to about ${n.toLocaleString("en-IN")}`,
  "suturo-opened": () => "opened the whole of Suturo",
  scratched: (n) => {
    const it = briefs[n - 1];
    return it ? `scratched the card and got the brief “${it.brief}” (${it.constraint})` : "scratched the card";
  },
  "knot-out": () => "pulled the knot out of the line",
  "string-played": () => "played the line like a string",
  "head-opened": () => "pressed his photo and looked inside his head",
  journey: (n) => `got to ${CHAPTERS[Math.min(n, CHAPTERS.length) - 1]?.place ?? "the start"} in the story of how he got here`,
};

const PAGE = {
  work: "Work, the homepage",
  craft: "Craft, his playground",
  about: "About, who he is and how he got here",
  study: "a case study",
} as const;

/** What they have done, oldest first, as sentences. Exported for the test. */
export function describe(here: Here): string {
  const all = new Map(here.deeds);
  const deeds = here.deeds.map(([d, n]) => DEED[d](n, all)).filter(Boolean);
  return [
    `Page: ${PAGE[here.page]}, in the ${here.dark ? "dark" : "light"} theme.`,
    here.showing.length ? `What they are looking at: ${showing(here.showing[0])}.` : "",
    here.showing.length > 1 ? `Also on their screen: ${here.showing.slice(1).map(showing).join("; ")}.` : "",
    deeds.length
      ? `So far on this visit, the latest last, they have: ${deeds.join("; ")}.`
      : "They have not touched anything yet.",
  ]
    .filter(Boolean)
    .join("\n");
}

/** Nothing anybody typed can close one of the tags it is put in. */
const plain = (text: string) => text.replaceAll("<", "‹").replaceAll(">", "›");

/** Everything that goes with one question. */
export function asked(question: string, here: Here | null = null, said: readonly Said[] = []): string {
  return [
    here && `<visitor>\n${describe(here)}\n</visitor>`,
    said.length > 0 &&
      `<conversation>\n${said.map((l) => `${l.by === "him" ? "You" : "Visitor"}: ${plain(l.text)}`).join("\n")}\n</conversation>`,
    `<question>${plain(question)}</question>`,
  ]
    .filter(Boolean)
    .join("\n\n");
}
