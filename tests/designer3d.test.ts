import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { ACTS, Performer, type Act } from "@/components/draft/DraftHome/perform";
import { REST, type Pose } from "@/components/draft/DraftHome/pose";
import { BONES } from "@/components/draft/DraftHome/rig";
import { Tightrope } from "@/components/draft/DraftHome/tightrope";

const POLE: Pose = { ...REST, pole: { at: [0, -94], angle: 0 }, feet: [[14, -12], [-14, -12]], tilt: [0, 0] };
/** Every bone still a rotation: nothing stretched, mirrored or lost. */
const sound = (him: Performer, size = 1) => {
  for (let i = 0; i < BONES; i++) {
    if (i >= 32 && !him.pen) continue;
    const m = him.bones.subarray(i * 12, i * 12 + 12);
    expect([...m].every(Number.isFinite)).toBe(true);
    const [a, b, c, , d, e, f, , g, h, k] = m;
    const det = a * (e * k - f * h) - b * (d * k - f * g) + c * (d * h - e * g);
    expect(det / size ** 3).toBeCloseTo(1, 2);
  }
};

describe("the sculpted designer", () => {
  it("is a mesh that fits its skeleton", () => {
    const raw = gunzipSync(readFileSync("public/media/draft-home/figure.bin"));
    const [n, count, solid, glass] = [0, 4, 8, 12].map((o) => raw.readUInt32LE(o));
    expect(raw.length).toBe(16 + n * 16 + count * 2);
    expect(n).toBeLessThan(65536);
    expect(solid).toBeLessThan(glass);
    expect(glass).toBeLessThan(count);
    const bones = raw.subarray(16 + n * 13, 16 + n * 15);
    expect(Math.max(...bones)).toBeLessThan(BONES);
  });

  it.each(Object.keys(ACTS) as Act[])("stays in one piece through a %s", (act) => {
    const him = new Performer();
    him.play(POLE, 1 / 60);
    him.do(act);
    for (let i = 0; i < 150; i++) {
      him.play(POLE, 1 / 60, { size: 0.9 });
      sound(him, 0.9);
    }
    expect(him.act).toBe(null);
  });

  it("stays in one piece drawing, falling, hanging, sitting and wondering", () => {
    const him = new Performer();
    for (let i = 0; i < 200; i++) {
      const flail = i > 60 && i < 100 ? 1 : 0;
      him.play({ ...REST, tip: [40 + i * 2, -100 - i], flail, time: i / 60, yaw: 0.6 }, 1 / 60, { hang: i > 120 ? 1 : 0, at: [0, -i, -40] });
      sound(him);
    }
    him.sat = 1;
    him.wonder = 1;
    him.play(POLE, 1 / 60);
    sound(him);
  });
});

describe("getting about", () => {
  const up = () => {
    const r = new Tightrope(1480, 740, 0.96, 24);
    r.drop();
    for (let i = 0; i < 480; i++) r.step(1 / 60);
    return r;
  };
  it("walks to where it is told and stops there, still on the line", () => {
    const r = up();
    r.walk(1100);
    for (let i = 0; i < 480; i++) r.step(1 / 60);
    expect(r.phase).toBe("on");
    expect(r.walking).toBe(false);
    expect(Math.abs(r.x - 1100)).toBeLessThan(12);
  });
  it("jumps, and lands on its feet", () => {
    const r = up();
    r.steady = 1;
    r.hop(660);
    let high = 0;
    for (let i = 0; i < 120; i++) {
      r.step(1 / 60);
      high = Math.min(high, r.body);
    }
    expect(high).toBeLessThan(-90);
    expect(r.phase).toBe("on");
    expect(r.worry).toBeLessThan(0.4);
  });
});
