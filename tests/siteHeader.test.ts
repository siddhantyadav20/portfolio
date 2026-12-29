import { describe, expect, it } from "vitest";
import { BOOT_SCRIPT } from "@/components/draft/DraftHome/arrival";
import { CRAFT, isStudy, studyAt, WORK } from "@/components/site/sections";
import { readingAt } from "@/components/site/useReading";

const walk = (...ys: number[]) =>
  ys.reduce((at, y) => readingAt(at, y), { y: 0, run: 0, away: false, down: false });

describe("the header on a case study", () => {
  it("is whole at the top, however it got there", () => {
    expect(walk(40)).toMatchObject({ away: false, down: false });
    expect(walk(2000, 0)).toMatchObject({ away: false, down: false });
  });

  it("folds going down", () => {
    expect(walk(300)).toMatchObject({ away: true, down: true });
  });

  it("brings the tabs back going up, and not the card", () => {
    expect(walk(2000, 1960, 1900)).toMatchObject({ away: true, down: false });
  });

  it("does not answer a finger settling", () => {
    expect(walk(2000, 1980, 1960)).toMatchObject({ down: true });
    expect(walk(2000, 1900, 1910, 1920)).toMatchObject({ down: false });
  });

  it("adds up a slow scroll", () => {
    expect(walk(2000, 1900, 1910, 1920, 1935)).toMatchObject({ down: true });
  });
});

describe("where things are", () => {
  it("knows a study from the homepage", () => {
    expect(isStudy(studyAt("search"))).toBe(true);
    expect(isStudy(WORK)).toBe(false);
    expect(isStudy(CRAFT)).toBe(false);
  });

  it("opens only on the homepage", () => {
    const run = (pathname: string) => {
      const set: string[] = [];
      const html = { setAttribute: (name: string) => set.push(name), getAttribute: () => null };
      new Function("location", "performance", "matchMedia", "localStorage", "document", "window", "fetch", "setTimeout", BOOT_SCRIPT)(
        { pathname, search: "" },
        { getEntriesByType: () => [] },
        () => ({ matches: false }),
        { getItem: () => null },
        { documentElement: html },
        {},
        () => Promise.resolve(),
        () => 0,
      );
      return set;
    };
    expect(run(WORK)).toHaveLength(1);
    expect(run(studyAt("search"))).toHaveLength(0);
    expect(run(CRAFT)).toHaveLength(0);
  });
});
