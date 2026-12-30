import { CRAFT, studyAt } from "@/components/site/sections";
import { intro, linkedin } from "@/content/site";

/**
 * Where an answer can offer to take somebody: a button under it. The chat
 * names one by its id, and what that id does is decided here.
 */
export type Place = {
  /** What the button says. */
  label: string;
  /** What the chat is told it is. */
  what: string;
  href: string;
  /** On Craft: opened over the page, or only gone to. */
  room?: true;
  external?: true;
};

const room = (key: string, label: string, what: string): Place => ({ label, what, href: `${CRAFT}?${key}`, room: true });
const spot = (id: string, label: string, what: string): Place => ({ label, what, href: `${CRAFT}#${id}` });

export const PLACES: Readonly<Record<string, Place>> = {
  hoops: room("hoops", "Play Hoops", "the whole Hoops game"),
  found: room("found", "Play Found", "Found, the mystery on a phone"),
  suturo: room("suturo", "Open Suturo", "the whole Suturo app"),
  workspace: room("canvas", "Open my WorkSpace", "the canvas"),
  logo: spot("logo", "Bend my logo", "the logo that bends"),
  "mini-me": spot("mini-me", "Meet mini me", "the 3D figure of him"),
  "scratch-card": spot("scratch-card", "Get a brief", "the scratch card with a design brief on it"),
  stickers: spot("stickers", "See the stickers", "the stickers"),
  "drawing-pad": spot("drawing-pad", "Draw something", "the pad to draw on"),
  knot: spot("knot", "Pull the knot", "the knotted line"),
  craft: { label: "Go to Craft", what: "the Craft page", href: CRAFT },
  "case-winspect": { label: "Read case study", what: "the WINspect report writing case study", href: studyAt("inspection-photos") },
  "case-search": { label: "Read case study", what: "the Search case study", href: studyAt("search") },
  "case-design-system": { label: "Read case study", what: "the design system case study", href: studyAt("design-system") },
  ...(intro.resumeHref ? { resume: { label: "Open my résumé", what: "his résumé", href: intro.resumeHref, external: true } } : {}),
  linkedin: { label: "Open LinkedIn", what: "his LinkedIn", href: linkedin.href, external: true },
};

/** Not a page: the letter that can be written from anywhere. */
export const EMAIL = "email";

const STUDY: Record<string, string> = {
  "inspection-photos": "case-winspect",
  search: "case-search",
  "design-system": "case-design-system",
};

/**
 * The button for an answer, from the ids it was drawn from: the first it chose
 * to offer, or else the case study it leaned on.
 */
export function placeOf(sources: readonly string[]): string | undefined {
  for (const s of sources) {
    if (!s.startsWith("go:")) continue;
    const id = s.slice(3);
    if (id === EMAIL || Object.hasOwn(PLACES, id)) return id;
  }
  for (const s of sources) {
    const study = /^(?:study|outcome|section|line):([\w-]+)/.exec(s)?.[1];
    if (study && Object.hasOwn(STUDY, study)) return STUDY[study];
  }
}
