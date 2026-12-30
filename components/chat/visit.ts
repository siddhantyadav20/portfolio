import { CRAFT, isStudy } from "@/components/site/sections";
import { DEEDS, SHOWN, type Deed, type Here, type Shown, type Thing } from "./context";

/**
 * What has been done on this visit, so that the chat can be asked about it.
 *
 * Kept in the tab and gone with it. It leaves the browser only alongside a
 * question somebody has chosen to ask.
 */
const KEY = "sy-visit";
let visit: { from: number; deeds: Map<Deed, number> } | null = null;
let saving = 0;

function mine() {
  if (visit) return visit;
  visit = { from: Date.now(), deeds: new Map() };
  try {
    const kept = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as { from?: number; deeds?: [Deed, number][] } | null;
    if (kept?.from) visit.from = kept.from;
    for (const [d, n] of kept?.deeds ?? []) if (DEEDS.includes(d)) visit.deeds.set(d, n);
  } catch {
    // Nothing kept, or nowhere to keep it.
  }
  return visit;
}

/** They did it: once more, or this much of it. */
export function did(deed: Deed, n?: number) {
  const { from, deeds } = mine();
  const now = n ?? (deeds.get(deed) ?? 0) + 1;
  // Taken out first, so that the latest is always last.
  deeds.delete(deed);
  deeds.set(deed, now);
  window.clearTimeout(saving);
  saving = window.setTimeout(() => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ from, deeds: [...deeds] }));
    } catch {}
  }, 400);
}

export const done = (deed: Deed) => mine().deeds.get(deed) ?? 0;

/** Goes on whatever the chat should know is being looked at. */
export const showing = (what: Shown) => ({ "data-showing": what });
export const thing = (what: Thing) => ({ id: what, ...showing(what) });

/** What there is enough of on the screen to be looking at, biggest first. */
function onScreen(): Shown[] {
  return [...document.querySelectorAll<HTMLElement>("[data-showing]")]
    .map((el) => {
      const r = el.getBoundingClientRect();
      const high = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
      const wide = Math.min(r.right, innerWidth) - Math.max(r.left, 0);
      const seen = high > 0 && wide > 0 ? high * wide : 0;
      return { what: el.dataset.showing as Shown, seen, part: seen / (r.width * r.height || 1) };
    })
    .filter(({ what, seen, part }) => SHOWN.includes(what) && (part > 0.5 || seen > innerWidth * innerHeight * 0.3))
    .sort((a, b) => b.seen - a.seen)
    .slice(0, 4)
    .map(({ what }) => what);
}

export function here(): Here {
  const { from, deeds } = mine();
  const path = window.location.pathname;
  return {
    page: path === CRAFT ? "craft" : isStudy(path) ? "study" : "work",
    dark: document.documentElement.dataset.theme === "dark",
    minutes: Math.round((Date.now() - from) / 60_000),
    showing: onScreen(),
    deeds: [...deeds],
  };
}
