import { existsSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { asked, dress, FILE, flatten, GEAR, gearBones, MANNER, STAGES, STOOD, wears } from "@/components/about/gear";
import { CHAPTERS, OFF, POWERS } from "@/components/about/story";
import { Performer } from "@/components/draft/DraftHome/perform";
import { BONES } from "@/components/draft/DraftHome/rig";

describe("what he has with him", () => {
  it("is a file with a bone for each thing and no more", () => {
    const raw = gunzipSync(readFileSync(`public${FILE}`));
    const [n, count, solid, glass] = [0, 4, 8, 12].map((o) => raw.readUInt32LE(o));
    expect(raw.length).toBe(16 + n * 16 + count * 2);
    expect(n).toBeLessThan(65536);
    expect(solid).toBeLessThan(glass);
    const used = new Set(raw.subarray(16 + n * 13, 16 + n * 15));
    expect([...used].sort((a, b) => a - b)).toEqual(GEAR.map((_, i) => i));
    expect(GEAR.length).toBeLessThanOrEqual(BONES);
  });

  it("is all worn somewhere", () => {
    for (const gear of GEAR) expect(STAGES.some((stage) => wears(stage, gear) !== undefined)).toBe(true);
  });

  it.each(STAGES)("is where it goes, all the way round, for %s", (stage) => {
    const him = new Performer();
    const out = gearBones();
    him.sat = MANNER[stage].sat ? 1 : 0;
    for (let i = 0; i <= 90; i++) {
      const round = (i / 90) * Math.PI * 2;
      him.play({ ...STOOD, ...MANNER[stage] }, 1 / 60, { at: [0, MANNER[stage].up, 0], round, ask: asked(stage, i / 60) });
      flatten(him.bones, wears(stage, "hat") === undefined ? 0 : 1);
      dress(out, him.bones, (gear) => (wears(stage, gear) === undefined ? 0 : 1), { round, time: i / 60 });
      expect([...him.bones, ...out].every(Number.isFinite)).toBe(true);
      GEAR.forEach((gear, k) => {
        const there = out.subarray(k * 12, k * 12 + 12).some((v) => v !== 0);
        // Its light is only there when it lands on the house.
        if (gear !== "spot") expect(there, gear).toBe(wears(stage, gear) !== undefined);
      });
    }
  });
});

describe("the About page", () => {
  it("has a chapter for each way he is dressed, in order", () => {
    expect(CHAPTERS.map((c) => c.id)).toEqual([...STAGES]);
    const years = CHAPTERS.map((c) => c.from);
    expect(years).toEqual([...years].sort());
  });

  it("only shows pictures there are", () => {
    for (const src of [...POWERS.map((p) => p.proof.image), ...OFF.photos.map((p) => p.src)]) expect(existsSync(`public${src}`), src).toBe(true);
  });
});
