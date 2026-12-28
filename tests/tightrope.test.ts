import { describe, expect, it } from "vitest";
import { Tightrope } from "@/components/draft/DraftHome/tightrope";
import { figure } from "@/components/draft/DraftHome/pose";

const desk = () => new Tightrope(1480, 740, 1.06, 26);
const phone = () => new Tightrope(430, 215, 0.8, 13);
const run = (r: Tightrope, s: number, each?: (r: Tightrope) => void) => {
  for (let i = 0; i < s * 60; i++) {
    r.step(1 / 60);
    each?.(r);
  }
};

describe.each([["desk", desk], ["phone", phone]] as const)("the tightrope, %s", (_, make) => {
  it("catches him, and he gets his balance and his pen", () => {
    const r = make();
    r.drop();
    let most = 0;
    run(r, 8, (r) => r.phase === "on" && (most = Math.max(most, Math.abs(r.tip))));
    expect(r.phase).toBe("on");
    expect(r.pen.state).toBe("held");
    expect(most).toBeGreaterThan(0.12);
    expect(most).toBeLessThan(0.8);
    expect(Math.abs(r.tip)).toBeLessThan(0.15);
    expect(r.at(r.x)).toBeGreaterThan(5);
  });

  it("is rattled by the line moving, and stays on it", () => {
    const r = make();
    r.drop();
    run(r, 8);
    r.pluck(r.length * 0.3, 900);
    let most = 0;
    run(r, 5, (r) => (most = Math.max(most, r.worry)));
    expect(most).toBeGreaterThan(0.3);
    expect(r.phase).toBe("on");
  });

  it("can be shaken off, and comes back", () => {
    const r = make();
    r.drop();
    run(r, 8);
    let fell = false;
    for (let i = 0; i < 14 && !fell; i++) {
      r.poke(1);
      run(r, 0.12);
      fell = r.phase === "lost";
    }
    expect(fell).toBe(true);
    run(r, 3);
    expect(r.phase).toBe("gone");
    r.drop();
    run(r, 8);
    expect(r.phase).toBe("on");
  });

  it("never draws anything that is not a number", () => {
    const r = make();
    r.drop();
    run(r, 6, (r) => {
      r.grab = Math.sin(r.time * 4) > 0 ? { x: r.length * 0.4, y: 110 } : null;
      expect(JSON.stringify(figure(r.pose(1 / 60)))).not.toMatch(/NaN|null|Infinity/);
      expect(r.path(0.5)).not.toMatch(/NaN|Infinity/);
    });
  });
});
