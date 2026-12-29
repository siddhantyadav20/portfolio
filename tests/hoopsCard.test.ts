import { describe, expect, it } from "vitest";
import { RIM, fly, lob, meet, type V3 } from "@/components/craft/Hoops/ball";
import { GOOD, PERFECT, shoot } from "@/components/craft/Hoops/play";

/* The shot on the Hoops card. What a visitor is told ("let go on the green")
   has to be true every time, and what misses has to miss by itself: nothing in
   the card decides the outcome, so this is where it is known. */

/** A repeatable dice. */
const dice = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

function takes(off: number, n = 60) {
  const random = dice(41);
  let made = 0;
  for (let i = 0; i < n; i++) {
    const b = shoot(off, random);
    for (let k = 0; k < 240 * 5; k++) {
      const y = b.p[1];
      fly(b, 1 / 240);
      meet(b, () => {});
      if (y >= RIM.y && b.p[1] < RIM.y && Math.hypot(b.p[0] - RIM.x, b.p[2] - RIM.z) < RIM.r - 0.025) {
        made += 1;
        break;
      }
    }
  }
  return made / n;
}

describe("the shot on the Hoops card", () => {
  it("goes in whenever it is let go on the green", () => {
    for (const off of [0, PERFECT * 0.9, -PERFECT * 0.9]) expect(takes(off)).toBe(1);
  });

  it("can go either way just outside it", () => {
    for (const off of [0.1, -0.1]) {
      expect(takes(off)).toBeGreaterThan(0.1);
      expect(takes(off)).toBeLessThan(0.98);
    }
  });

  it("misses when it is well off", () => {
    for (const off of [GOOD * 1.6, -GOOD * 1.6]) expect(takes(off)).toBeLessThan(0.1);
  });

  it("throws the ball back to his hands, not past them", () => {
    const to: V3 = [-0.106, 1.713, 8.152];
    const from: V3 = [0.35, 0.7, -1.9];
    const b = { p: [...from] as V3, ...lob(from, to, 0.8) };
    for (let i = 0; i < 192; i++) fly(b, 1 / 240);
    expect(Math.hypot(b.p[0] - to[0], b.p[1] - to[1], b.p[2] - to[2])).toBeLessThan(0.03);
  });
});
