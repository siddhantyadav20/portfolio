import { LAST, SEATS } from "./allotted";

/** The ranks are on a log scale: the first hundred are as wide as the last
    ninety thousand, because that is how differently they matter. */
const SPAN = Math.log10(LAST);
export const rankAt = (t: number) => {
  const r = 10 ** (Math.min(1, Math.max(0, t)) * SPAN);
  // Nobody means 41,237 when they are dragging.
  const step = r < 100 ? 1 : r < 1000 ? 5 : r < 10000 ? 10 : 100;
  return Math.round(r / step) * step;
};
export const placeOf = (rank: number) => Math.log10(Math.max(1, rank)) / SPAN;

/** Where in the list a place on the axis is. Goes smoothly from one seat to
    the next, so the list turns with the hand and does not jump. */
export function rowAt(t: number) {
  const n = SEATS.length;
  let i = 0;
  while (i < n - 1 && placeOf(SEATS[i + 1][0]) <= t) i++;
  if (i === n - 1) return n - 1;
  const a = placeOf(SEATS[i][0]);
  const b = placeOf(SEATS[i + 1][0]);
  return i + Math.min(1, Math.max(0, (t - a) / (b - a)));
}

/** 1,00,000, the way it is written there. */
export const inIndia = (n: number) => n.toLocaleString("en-IN");
