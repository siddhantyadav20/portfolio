/**
 * Sculpts what the designer has with him on the About page, and writes it to
 * public/media/about/gear.bin.
 *
 *   node scripts/figure/gear.mjs
 *
 * One mesh, and each thing in it on a bone of its own, in the order of GEAR in
 * components/about/gear.ts, which is what puts them on him. Things he wears are
 * in his own terms, as build.mjs has him; the rest are about their own middle.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { M, V, all, bodice, both, box, clamp, cut, egg, frame, hex, melt, mix, norm, out, rod, sides, step, tint, workshop } from "./kit.mjs";

const OUT = fileURLToPath(new URL("../../public/media/about/gear.bin", import.meta.url));
const B = Object.fromEntries(
  ["pack", "books", "laptop", "phone", "say1", "say2", "say3", "vestHips", "vestChest", "hat", "plan", "bricks", "torch", "tablet", "roof", "beam", "spot"].map((n, i) => [n, i]),
);

/** Only what is in the same place can throw a shade on it. */
let about = [];
const { tris, put, sculpt, tube, block, coin, lathe, part, pack } = workshop((p) => about.reduce((d, f) => Math.min(d, f(p)), 1e3));
const thing = (name, shapes, fn) =>
  part(name, () => {
    about = shapes;
    fn();
  });
const flat = (rgb, mat, bone) => () => [rgb, mat, bone];
const white = hex("#fff8ec");

// ---- the university: a bag, three books to sit on, and a laptop
const CLAY = hex("#b9503b");
const CLAY_2 = hex("#8d3a2b");
const bag = all([box([0, 118, -37], [25, 32, 14], 11), box([0, 103, -51], [18, 13, 6], 5)], 3);
const along = (pts, r) => all(pts.slice(1).map((b, i) => rod(pts[i], b, r)), 2);
const straps = sides(along([[15, 150, -26], [18, 157.5, -10], [20, 156.5, 4], [21.5, 146, 15.5], [23.5, 128, 20.5], [27, 110, 17], [29.5, 100, 4], [25, 96, -24]], 2.9));
thing("pack", [bag, straps, bodice], () => {
  sculpt(bag, [-27, 84, -60], [27, 152, -20], 3.4, (p) => [Math.abs(p[1] - 116) < 2 && p[2] < -44 ? CLAY_2 : CLAY, M.cloth, B.pack]);
  sculpt(straps, [-34, 90, -32], [34, 162, 26], 2.5, flat(CLAY_2, M.cloth, B.pack));
});

const BOOKS = [
  { y: 9.5, h: 9.5, w: 41, d: 27, a: 0.05, x: 0, rgb: hex("#34546b") },
  { y: 26.5, h: 7.5, w: 37, d: 25, a: -0.11, x: 2, rgb: hex("#d9a13f") },
  { y: 42, h: 8, w: 39, d: 26, a: 0.06, x: -2, rgb: hex("#5d7a5c") },
].map((b) => {
  const axes = [[b.x, b.y, -6], [Math.cos(b.a), 0, Math.sin(b.a)], [0, 1, 0], [-Math.sin(b.a), 0, Math.cos(b.a)]];
  const inside = frame(...axes);
  return { ...b, to: out(...axes), whole: (p) => box([0, 0, 0], [b.w, b.h, b.d], 1)(inside(p)) };
});
thing("books", BOOKS.map((b) => b.whole), () => {
  for (const { to, w, h, d, rgb } of BOOKS) {
    const off = (x, y, z) => (q) => to([q[0] + x, q[1] + y, q[2] + z]);
    block(off(0, 0, -1.5), [w - 1.8, h - 1.5, d - 1.8], 0.6, flat(hex("#efe6d3"), M.cloth, B.books));
    for (const y of [-1, 1]) block(off(0, y * (h - 0.9), 0), [w, 0.9, d], 0.8, flat(rgb, M.rubber, B.books));
    // Bound at the front, so that is its back we are looking at.
    block(off(0, 0, d - 0.9), [w, h, 1.4], 1.3, flat(rgb, M.rubber, B.books));
    for (const x of [-0.66, 0.66]) block(off(x * w, 0, d - 0.7), [1.7, h - 0.4, 1.4], 0.3, flat(white, M.rubber, B.books));
  }
});

const TIN = hex("#c3c8d0");
const LID = norm([0, Math.cos(0.3), Math.sin(0.3)]);
const AWAY = [0, -LID[2], LID[1]];
const hinge = V.add([0, 1.2, 16.5], V.mul(LID, 16.5));
const upright = out(hinge, [1, 0, 0], LID, AWAY);
const deck = box([0, 0, 0], [25, 1.5, 17], 1.3);
const lid = (p) => box([0, 0, 0], [25, 16.5, 1.1], 1)(frame(hinge, [1, 0, 0], LID, AWAY)(p));
thing("laptop", [deck, lid], () => {
  const same = (q) => q;
  block(same, [25, 1.5, 17], 1.3, flat(TIN, M.rubber, B.laptop));
  block((q) => V.add(q, [0, 1.3, 4]), [21, 0.4, 8.5], 0.3, flat(hex("#3a3d45"), M.rubber, B.laptop));
  block(upright, [25, 16.5, 1.1], 1, flat(TIN, M.rubber, B.laptop));
  block((q) => upright([q[0], q[1], q[2] - 1]), [23, 14.5, 0.3], 0.2, flat(hex("#dcebff"), M.eye, B.laptop));
  // What has been stuck on it.
  coin((q) => upright([q[0] - 11, q[1] + 4, q[2] + 1.25]), 5, flat(hex("#ff8536"), M.gloss, B.laptop));
  coin((q) => upright([q[0] + 2, q[1] - 5.5, q[2] + 1.25]), 3.6, flat(hex("#3d8a6b"), M.gloss, B.laptop));
  block((q) => upright([q[0] + 13, q[1] + 5.5, q[2] + 1.1]), [5.5, 2.6, 0.3], 0.2, flat(hex("#2f3540"), M.gloss, B.laptop));
});

// ---- LikeMinds: a phone, and what is being said on it
const INK = hex("#22252c");
const slab = box([0, 0, 0], [8.6, 1.3, 17.5], 1.25);
thing("phone", [slab], () => {
  block((q) => q, [8.6, 1.3, 17.5], 1.25, flat(INK, M.gloss, B.phone));
  block((q) => V.add(q, [0, 1.2, 0]), [7.6, 0.25, 16.2], 0.2, flat(hex("#cfe2ff"), M.eye, B.phone));
  for (const x of [-4, 1.5]) coin((q) => [x + q[0], -1.4, 12 - q[1]], 1.9, flat(hex("#5b606b"), M.gloss, B.phone));
});
const bubble = (bone, w, h, rgb, tail, marks, ink) => {
  const body = box([0, 0, 0], [w, h, 6.5], 6.4);
  const round = (p) => Math.max(Math.hypot(Math.max(Math.abs(p[0]) - w + h * 0.92, 0), Math.max(Math.abs(p[1]) - h * 0.08, 0)) - h * 0.92, Math.abs(p[2]) - 6.5);
  const hook = rod([tail * (w - h * 0.7), -h * 0.5, 0], [tail * (w + 1), -h - 5, 0], 6, 1.2);
  const whole = (p) => melt(both(body(p), round(p), 5), hook(p), 5);
  thing(bone, [whole], () => {
    sculpt(whole, [-w - 5, -h - 9, -8], [w + 5, h, 8], 2.1, flat(rgb, M.gloss, B[bone]));
    marks.forEach(([f, r]) => sculpt(f, r[0], r[1], 1.1, flat(ink, M.rubber, B[bone])));
  });
};
const dot = (x, r = 4) => [egg([x, 0, 6.6], [r, r, 1.8]), [[x - r, -r, 4], [x + r, r, 9]]];
const line = (x0, x1, y) => [rod([x0, y, 6.6], [x1, y, 6.6], 1.9), [[x0 - 2, y - 2, 4], [x1 + 2, y + 2, 9]]];
const heart = (p) => {
  const x = Math.abs(p[0]) / 9.5;
  const y = (p[1] + 1) / 9.5;
  const d = x * x + (y * 1.12 - Math.sqrt(x) * 0.62) ** 2 - 0.72;
  return Math.max(d * 4, Math.abs(p[2] - 6.4) - 1.7);
};
bubble("say1", 31, 18, hex("#ff8536"), -1, [dot(-12), dot(0), dot(12)], white);
bubble("say2", 35, 20, hex("#f7f1e6"), 1, [line(-21, 20, 5.5), line(-21, 6, -5)], hex("#7d8698"));
bubble("say3", 20, 18, hex("#4f76b8"), -1, [[heart, [[-10, -10, 4], [10, 10, 9]]]], white);

// ---- Mistry.Store: a hat, a vest, the drawings, and some of the stock
const SUN = hex("#f6bd2d");
const shell = (p) => {
  const dome = egg([0, 237, -3], [62.5, 55, 72])(p);
  const ridge = egg([0, 237, -3], [10, 58, 73])(p);
  const ribs = egg([0, 237, -3], [35, 56, 73])(p);
  const crown = melt(melt(dome, ridge, 6), ribs, 6);
  const brim = Math.max(egg([0, 237, 3], [68, 60, 84])(p), Math.abs(p[1] - 236.5 + Math.max(0, p[2] - 30) * 0.06) - 2.7);
  const hollow = egg([0, 232, -3], [56.5, 52, 66])(p);
  return melt(cut(both(crown, 236 - p[1], 1), hollow, 1), cut(brim, hollow, 1), 4);
};
thing("hat", [shell], () => {
  sculpt(shell, [-72, 224, -88], [72, 299, 94], 3.9, flat(SUN, M.gloss, B.hat));
  // Its lip, which goes round smoothly as the brim's own edge does not.
  tube(Array.from({ length: 56 }, (_, i) => {
    const a = (i / 56) * Math.PI * 2;
    const z = 3 + Math.sin(a) * 83;
    return [Math.cos(a) * 67, 236.5 - Math.max(0, z - 30) * 0.06, z];
  }), 3.4, 8, true, flat(SUN, M.gloss, B.hat));
});

const VEST = hex("#ff7a2c");
const TAPE = hex("#eef2c4");
const ARM = [Math.cos(0.7), -Math.sin(0.7), 0];
const sleeve = rod([25, 143, 0], V.add([25, 143, 0], V.mul(ARM, 42)), 13, 11.8);
const vest = (p) => {
  const x = Math.abs(p[0]);
  // His shirt, and a bit more: most of all over the shoulder, which moves under it.
  let d = melt(bodice(p), sleeve([x, p[1], p[2]]), 9) - 2.3 - 1.6 * step(p[1], 128, 146);
  d = both(d, 74 - p[1], 1.5);
  d = both(d, x - mix(40, 24.5, step(p[1], 102, 132)), 2);
  d = cut(d, egg([0, 161, 2], [15.5, 16, 17])(p), 2);
  return cut(d, Math.max(x - (p[1] - 116) * 0.44, 4 - p[2]) * 0.9, 1.5);
};
thing("vest", [vest], () =>
  sculpt(vest, [-38, 70, -28], [38, 160, 28], 2.1, (p) => {
    const y = p[1];
    const x = Math.abs(p[0]);
    const band = (v, r) => step(Math.abs(v), r + 0.7, r - 0.7);
    const tape = Math.max(band(y - 87, 3.8), band(y - 104, 3.8), band(x - 18, 3.2) * step(y, 105, 107));
    return [tint(tint(VEST, hex("#b94d10"), band(x, 0.9) * step(p[2], 0, 4)), TAPE, tape), M.cloth, B.vestHips, B.vestChest, step(y, 88, 122)];
  }),
);

const roll = (c, r, l, turns) => (p) => {
  const y = p[1] - c[1];
  const z = p[2] - c[2];
  const a = Math.atan2(z, y) / (Math.PI * 2) + 0.5;
  // Paper, wound: a wall that comes in as it goes round.
  let d = 1e3;
  for (let i = 0; i < turns; i++) d = Math.min(d, Math.abs(Math.hypot(y, z) - r + (i + a) * 1.7) - 0.75);
  return Math.max(Math.abs(p[0] - c[0]) - l, d * 0.9);
};
const rolls = [roll([0, 0, 0], 7, 47, 2), roll([5, 9.5, 5], 5.4, 41, 2)];
thing("plan", rolls, () => {
  rolls.forEach((f, i) => sculpt(f, [-48, -8 + i * 3, -8], [48, 8 + i * 9, 8 + i * 5], 1.9, (p) => {
    const r = Math.hypot(p[1] - i * 9.5, p[2] - i * 5);
    const edge = r < (i ? 4.6 : 6.1);
    return [edge || i ? hex("#3c6fb4") : hex("#f3eee2"), M.cloth, B.plan];
  }));
  tube(Array.from({ length: 20 }, (_, i) => {
    const q = (i / 20) * Math.PI * 2;
    return [-14, Math.cos(q) * 7.6, Math.sin(q) * 7.600];
  }), 0.9, 5, true, flat(hex("#d4493a"), M.rubber, B.plan));
});

const BRICK = hex("#b4573d");
const bricks = [[-21, 8.5, 0, 0.06], [22, 8.5, 2, -0.09], [-1, 25.5, 1, 0.16], [3, 42.500, 0, -0.34]].map(([x, y, z, a]) => {
  const axes = [[x, y, z], [Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]];
  const inside = frame(...axes);
  return { to: out(...axes), f: (p) => box([0, 0, 0], [20, 8.300, 10.5], 1.5)(inside(p)), a };
});
thing("bricks", bricks.map((b) => b.f), () => {
  for (const { to, a } of bricks) {
    const rgb = tint(BRICK, hex("#8f3f2b"), 0.5 + 0.5 * Math.sin(a * 40));
    block(to, [20, 8.300, 10.5], 1.5, flat(rgb, M.cloth, B.bricks));
    for (const x of [-11, 0, 11]) coin((q) => to([x + q[0], 8.4, -q[1]]), 3, flat(hex("#5e2a1d"), M.cloth, B.bricks));
  }
});

// ---- WIN: a torch and what it is pointed at, and the report
const BLACK = hex("#2a2c33");
thing("torch", [() => 1e3], () => {
  lathe([[-37, 0], [-37, 5], [-35.500, 6], [-4, 6], [0, 6.6], [6, 10.5], [15, 11.5], [17, 11.5], [17, 9.8]], 20, flat(BLACK, M.rubber, B.torch));
  lathe([[-9, 6.1], [-8.500, 7], [-5, 7], [-4.500, 6.1]], 20, flat(hex("#ff8536"), M.rubber, B.torch));
  lathe([[16, 9.9], [16.300, 9.2], [16.6, 0]], 20, flat(hex("#fff3c9"), M.eye, B.torch));
});
const pad = box([0, 0, 0], [18, 1.500, 25], 1.45);
thing("tablet", [pad], () => {
  block((q) => q, [18, 1.5, 25], 1.45, flat(BLACK, M.gloss, B.tablet));
  const on = (x, z, w, h, rgb, y = 1.6) => block((q) => V.add(q, [x, y, z]), [w, 0.2, h], 0.15, flat(rgb, M.eye, B.tablet));
  on(0, 0, 16, 23, hex("#f6f8fb"), 1.4);
  on(0, -14, 13, 6, hex("#5f8fc4"));
  on(-3, -3, 10, 1.300, hex("#2f3540"));
  on(0, 3, 13, 1, hex("#aab3c0"));
  on(-2, 8, 11, 1, hex("#aab3c0"));
  on(-7, 16, 6, 2.6, hex("#ff8536"));
});

/* The end of a house, from the eaves up. About the middle of its eaves. */
const PITCH = 0.5;
const HALF = 128;
const PEAK = HALF * Math.tan(PITCH);
const SLOPE = [Math.cos(PITCH), -Math.sin(PITCH), 0];
const OUTWARD = [Math.sin(PITCH), Math.cos(PITCH), 0];
const WALL = [-1, 1].map((m) => frame([0, PEAK, 0], [m * SLOPE[0], SLOPE[1], 0], [m * OUTWARD[0], OUTWARD[1], 0], [0, 0, 1]));
/** Along one side of the roof: down it, out of it, and towards us. */
const pitched = (m) => out([0, PEAK, 0], [m * SLOPE[0], SLOPE[1], 0], [m * OUTWARD[0], OUTWARD[1], 0], [0, 0, m]);
const house = [
  ...WALL.map((f) => (p) => box([74, -3, -4], [80, 5, 18], 1)(f(p))),
  (p) => box([0, -6, -4], [121, 4.5, 8], 1)(p),
];
const CREAM = hex("#f4f0e7");
thing("roof", house, () => {
  // Boards, each one over the one below it.
  for (let y = 0; y < PEAK - 6; y += 9) {
    const wide = (PEAK - y) / Math.tan(PITCH) - 2;
    if (wide > 8) block((q) => { const p = V.add(q, [0, y + 4.5, -8]); return [p[0], p[1], p[2] + (4.5 - q[1]) * 0.14]; }, [wide - 3, 4.5, 2], 0.5, flat(hex("#8fa3b4"), M.cloth, B.roof));
  }
  for (const m of [1, -1]) {
    const to = pitched(m);
    block((q) => to([q[0] + 72, q[1] - 5, q[2] + m * 2.5]), [73, 4.6, 4], 1, flat(CREAM, M.rubber, B.roof));
    for (let i = 0; i < 9; i++) {
      // Laid from the eaves up, so each has its tail over the next one down.
      const at = 5 + i * 17.3;
      block((q) => to([q[0] + at, q[1] + 2.2 + q[0] * 0.09, q[2] - m * 5]), [10.5, 1.5, 17], 0.7, flat(i % 2 ? hex("#4a4f5c") : hex("#3d414d"), M.cloth, B.roof));
    }
  }
  block((q) => V.add(q, [0, PEAK + 2, -5]), [5, 3, 17.5], 2.4, flat(hex("#343843"), M.cloth, B.roof));
  block((q) => V.add(q, [0, -6, -4]), [121, 4.5, 8], 1, flat(CREAM, M.rubber, B.roof));
  tube(Array.from({ length: 36 }, (_, i) => [Math.cos((i / 36) * Math.PI * 2) * 13.5, 29 + Math.sin((i / 36) * Math.PI * 2) * 13.5, -3]), 2.1, 8, true, flat(CREAM, M.rubber, B.roof));
  coin((q) => V.add(q, [0, 29, -4.8]), 13, flat(hex("#4c5866"), M.cloth, B.roof));
  for (const y of [-8, -3.5, 1, 5.500, 10]) block((q) => V.add(q, [0, 29 + y - 1, -3.6]), [Math.sqrt(168 - y * y) - 0.5, 1.4, 1], 0.4, flat(hex("#8b99a8"), M.cloth, B.roof));
});

// ---- light, which is see-through: how far along it is, and how far out
const opaque = tris.length;
thing("beam", [], () => lathe(Array.from({ length: 12 }, (_, i) => [mix(17, 217, i / 11), mix(9, 50, i / 11)]), 36, (x) => [[clamp((x - 17) / 200) * 255, 0, 0], M.beam, B.beam]));
thing("spot", [], () => {
  const c = put([0, 0, 0], [0, 0, 1], 1, [0, 255, 0], M.beam, B.spot);
  let was = [];
  for (let r = 1; r <= 8; r++) {
    const ring = Array.from({ length: 32 }, (_, i) => {
      const q = (i / 32) * Math.PI * 2;
      return put([Math.cos(q) * r * 7, Math.sin(q) * r * 7, 0], [0, 0, 1], 1, [(r / 8) * 255, 255, 0], M.beam, B.spot);
    });
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % 32];
      if (r === 1) tris.push(c, a, b);
      else tris.push(was[i], a, b, was[i], b, was[(i + 1) % 32]);
    });
    was = ring;
  }
});

const { zip, ...size } = pack(opaque);
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, zip);
console.log({ ...size, file: zip.length });
