import { describe, expect, it } from "vitest";
import { LOGO_PARTS } from "@/content/logo";
import { Jelly } from "@/components/craft/Mark/jelly";
import { LAST, SEATS, SPREAD } from "@/components/craft/Suturo/allotted";
import { placeOf, rankAt, rowAt } from "@/components/craft/Suturo/axis";

/* What the cards on Craft are drawn from. */

describe("the logo, soft", () => {
  it("is the logo until it is touched", () => {
    const j = new Jelly();
    const plain = (d: string) => d.match(/-?[\d.]+/g)!.map(Number);
    LOGO_PARTS.forEach((part, i) => {
      // Straight home is said with a Z, so that corner may be missing.
      const mine = plain(j.path(i));
      const theirs = plain(part.d);
      mine.forEach((n, k) => expect(n).toBeCloseTo(theirs[k], 1));
      expect(theirs.length - mine.length).toBeLessThanOrEqual(2);
    });
  });

  it("goes where it is pulled, takes its neighbours, and comes all the way back", () => {
    const j = new Jelly();
    const i = 13;
    const [x, y] = j.on[i];
    j.held = { what: { kind: "on", i }, x: x - 30, y: y - 20 };
    for (let n = 0; n < 60; n++) j.step(1 / 60);
    const [a, b] = j.at({ kind: "on", i });
    expect(Math.hypot(a - x, b - y)).toBeGreaterThan(20);
    j.held = null;
    let steps = 0;
    while (j.step(1 / 60) && steps < 1200) steps++;
    expect(steps).toBeLessThan(400);
    expect(j.path(0)).toBe(new Jelly().path(0));
  });

  it("does not fly apart however hard it is pulled", () => {
    const j = new Jelly();
    for (let n = 0; n < 400; n++) {
      j.held = { what: { kind: "on", i: n % j.on.length }, x: Math.sin(n) * 4000, y: Math.cos(n * 3) * 4000 };
      j.step(1 / 60);
      for (const d of j.d) expect(Math.abs(d)).toBeLessThan(140);
    }
  });
});

describe("Suturo's line", () => {
  it("has whole, ordered rows", () => {
    SEATS.forEach(([first, last, seats, course, college], i) => {
      expect(first).toBeLessThanOrEqual(last);
      expect(seats).toBeGreaterThan(0);
      // One seat has one rank, and more than one has more than one.
      expect(seats === 1).toBe(first === last);
      expect(course).toMatch(/^(MD|MS) \S/);
      expect(college.length).toBeLessThan(52);
      if (i) expect(first).toBeGreaterThan(SEATS[i - 1][0]);
    });
    expect(SPREAD.reduce((a, b) => a + b)).toBe(2127);
    expect(SEATS.at(-1)![0]).toBeLessThan(LAST);
  });

  it("finds a row by its own rank, and turns smoothly between them", () => {
    SEATS.forEach(([first], i) => expect(rowAt(placeOf(first))).toBeCloseTo(i, 5));
    let was = rowAt(0);
    for (let t = 0; t <= 1; t += 0.001) {
      const now = rowAt(t);
      expect(now).toBeGreaterThanOrEqual(was);
      expect(now - was).toBeLessThan(0.6);
      was = now;
    }
    expect(rankAt(0)).toBe(1);
    expect(rankAt(1)).toBe(LAST);
  });
});
