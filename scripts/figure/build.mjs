/**
 * Sculpts the designer and writes him to public/media/draft-home/figure.bin.
 *
 *   node scripts/figure/build.mjs
 *
 * Every part is a distance field: soft shapes melted into one another, so a
 * sleeve runs into a shirt and a cheek into a jaw with no seam to see. Each is
 * turned into one mesh, with its shading in the corners and creases worked out
 * here, and tied to the skeleton in components/draft/DraftHome/rig.ts.
 *
 * Units are the puppet's own: about 280 tall, feet at 0, y up, facing +z.
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { bodice, V, norm, clamp, mix, step, hex, tint, ball, egg, rod, box, lock, melt, cut, both, all, sides, frame, M, workshop } from "./kit.mjs";

const OUT = fileURLToPath(new URL("../../public/media/draft-home/figure.bin", import.meta.url));

// ---- the skeleton, in the order rig.ts has it
const B = { hips: 0, chest: 1, head: 2, hair: 3 };
["upper", "elbow", "fore", "hand", "fingers", "tips", "thumb"].forEach((n, i) => (B[`${n}1`] = 4 + i) && (B[`${n}2`] = 11 + i));
["thigh", "knee", "shin", "foot"].forEach((n, i) => (B[`${n}1`] = 18 + i) && (B[`${n}2`] = 22 + i));
["eye", "lid", "brow"].forEach((n, i) => (B[`${n}1`] = 26 + i) && (B[`${n}2`] = 29 + i));
B.pen = 32;
B.tail = 33;

// ---- where the joints are. The arms are out and down a little.
const D = [Math.cos(0.7), -Math.sin(0.7), 0];
const SHOULDER = [25, 143, 0];
const ELBOW = V.add(SHOULDER, V.mul(D, 38));
const WRIST = V.add(ELBOW, V.mul(D, 40));
const HAND = frame(WRIST, D, [-D[1], D[0], 0], [0, 0, 1]);
const HIP = [11, 82, 0];
const KNEE = [12, 46.7, 0];
const ANKLE = [13, 12, 0];

// ================================================================ him
const SKIN = hex("#cd9871");
const WARM = hex("#c0775a");
const BEARD = hex("#7f5b49");
const HAIR = hex("#241d20");

/** How far a place is from a stroke, looking at his face. */
const stroke = (p, a, b) => {
  const ab = [b[0] - a[0], b[1] - a[1]];
  const t = clamp(((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1]) / (ab[0] ** 2 + ab[1] ** 2));
  return Math.hypot(p[0] - a[0] - ab[0] * t, p[1] - a[1] - ab[1] * t);
};
const EYES = [18, 215.5];
const skull = (() => {
  // Long, and as wide at the jaw as at the temples.
  const main = all([egg([0, 227, -4], [38.5, 37, 41]), egg([0, 200, 0], [35.5, 34, 36.5])], 14);
  const low = all([ball([16.2, 183.5, 9], 15.5), ball([-16.2, 183.5, 9], 15.5), egg([0, 169, 17.5], [12.5, 11, 12.5])], 13);
  const cheeks = sides(ball([20.5, 198.5, 21], 12.5));
  const nose = all([
    rod([0, 218, 33.5], [0, 205, 39.5], 2.8, 4.2),
    egg([0, 202, 41], [4.9, 4.4, 5.2]),
    sides(egg([5.7, 200.8, 37.2], [3.4, 3.2, 4.4])),
  ], 5);
  const ear = sides((p) => cut(egg([39.5, 207, -3], [5.5, 11.5, 8.5])(p), egg([44, 208, 1.5], [3, 6.5, 5])(p), 3));
  const socket = sides(egg([EYES[0], EYES[1] + 0.5, 45], [13, 8.5, 9]));
  return (p) => {
    let d = melt(main(p), low(p), 13);
    d = melt(d, cheeks(p), 9);
    d = cut(d, socket(p), 8);
    d = melt(d, nose(p), 5.5);
    if (p[2] > 12) {
      const q = [Math.abs(p[0]), p[1]];
      // The folds a smile makes, the hollow over his lip, and the one under it.
      d += 0.85 * Math.exp(-((stroke(q, [10.8, 201.5], [19.5, 188]) / 2.8) ** 2));
      d += 0.9 * Math.exp(-((stroke(q, [0, 179.6], [6, 179.9]) / 2.3) ** 2));
      d += 0.5 * Math.exp(-((stroke(q, [0, 197.5], [0, 194]) / 1.8) ** 2));
      // And his lips themselves.
      d -= 1.1 * Math.exp(-((stroke(q, [0, 188.8], [8.5, 189]) / 1.9) ** 2));
      d -= 1.7 * Math.exp(-((stroke(q, [0, 184.4], [7, 185.1]) / 2.3) ** 2));
    }
    return melt(d, ear(p), 3);
  };
})();
const front = (x, y) => {
  let z = 60;
  for (let i = 0; i < 60; i++) z -= skull([x, y, z]) * 0.8;
  return z;
};
const neck = all([rod([0, 139, -1], [0, 178, -3], 13.5, 14), egg([0, 138, 3], [17, 11, 11])], 8);

const hand = (() => {
  const palm = box([10, 0, 0], [9.5, 4.1, 8.2], 4);
  const heel = rod([-2, 0, 0], [5, 0, 0], 5.8, 5.4);
  const thumb = rod([5, -1.5, 7], [15, -2.5, 14.5], 3.5, 3);
  const fingers = [-6, -2, 2, 6].map((z, i) => {
    const l = [12.5, 15, 15.500, 13.500][i];
    return rod([18, 0, z], [18 + l, -0.6, z * 1.12], 2.75, 2.5);
  });
  return (p) => {
    const q = HAND(p);
    let d = melt(palm(q), heel(q), 5);
    d = melt(d, thumb(q), 3);
    let f = 1e3;
    for (const g of fingers) f = melt(f, g(q), 0.8);
    return melt(d, f, 2.6);
  };
})();
const arm = rod(ELBOW, WRIST, 8, 6);
const arms = sides((p) => melt(arm(p), hand(p), 4));

// ---- hair: one mass, parted a little to our right and pushed over his forehead,
// and then a great many ends that will not lie flat
const hair = (() => {
  const cap = egg([0, 231, -7], [43, 41.5, 45]);
  const face = egg([0, 200, 46], [34.5, 38, 46]);
  const under = all([egg([0, 180, 6], [60, 32, 38]), box([0, 174, 0], [70, 22, 70], 6)], 6);
  const both2 = (a, m, b, r1, r2) => [1, -1].map((k) => lock([a[0] * k, a[1], a[2]], [m[0] * k, m[1], m[2]], [b[0] * k, b[1], b[2]], r1, r2));
  const mass = [
    // Most of it goes across to our left...
    lock([11, 268, 20], [6, 266, 58], [-9, 233, 50], 10, 1.5),
    lock([11, 269, 18], [-1, 268, 60], [-20, 229, 46.5], 11, 1.3),
    lock([10, 270, 16], [-10, 271, 58], [-30, 227, 40], 12, 1.5),
    lock([8, 270, 13], [-20, 274, 52], [-38, 225, 31], 12.5, 1.6),
    lock([5, 270, 9], [-34, 274, 40], [-42.5, 221, 22], 12.5, 1.8),
    lock([0, 269, 4], [-47, 269, 21], [-38.5, 210, 15], 12, 1.4),
    // ...and the rest to our right, with a bit of forehead in between.
    lock([14, 268, 18], [18, 268, 57], [15, 232, 48.5], 10, 1.4),
    lock([15, 268, 15], [28, 269, 51], [27, 228, 42], 11, 1.4),
    lock([17, 267, 11], [39, 267, 40], [36.5, 225, 32], 11.5, 1.6),
    lock([19, 266, 5], [49, 264, 22], [37.5, 210, 15], 11.5, 1.4),
    // Shorter over his ears and round the back.
    ...both2([20, 262, -4], [52, 257, 2], [40.5, 218, -2], 12, 2),
    ...both2([20, 260, -14], [52, 250, -20], [38, 209, -20], 13, 2.6),
    ...both2([13, 261, -22], [36, 250, -54], [23, 200, -36], 14, 3),
    ...both2([5, 261, -26], [12, 249, -63], [8, 195, -40], 14, 3.4),
  ];
  const ends = [];
  const PART = [11, 274, 4];
  for (let i = 0; i < 46; i++) {
    // Spread evenly over the top of him, and combed away from the parting.
    const u = (i + 0.5) / 46;
    const h = 1 - u * 0.92;
    const a = i * 2.39996;
    const w = Math.sqrt(1 - h * h);
    const n = [w * Math.cos(a), h, w * Math.sin(a)];
    if (n[2] > 0.62 && h < 0.55) continue;
    const on = (k) => [n[0] * 47 * k, 231 + n[1] * 45 * k, -6 + n[2] * 48 * k];
    const from = on(0.97);
    let way = V.sub(from, PART);
    way = V.sub(way, V.mul(n, V.dot(way, n)));
    const side = [n[1] * way[2] - n[2] * way[1], n[2] * way[0] - n[0] * way[2], n[0] * way[1] - n[1] * way[0]];
    const stray = Math.sin(i * 12.9898) * 0.55;
    way = norm(V.add(norm(way), V.mul(norm(side), stray)));
    const long = 23 + 9 * Math.abs(Math.sin(i * 4.7));
    const up = (5.5 + 4.5 * Math.abs(Math.sin(i * 7.3))) * (1 + 0.7 * step(h, 0.45, 0.85));
    const mid = V.add(V.add(from, V.mul(way, long * 0.55)), V.mul(n, up));
    const tip = V.add(V.add(from, V.mul(way, long)), V.mul(n, up * 0.7 - (long * long) / 130));
    ends.push(lock(from, mid, tip, 7, 1.5));
  }
  const f = (p) => {
    let d = cut(cap(p), face(p), 7);
    d = cut(d, under(p), 8);
    for (const l of mass) d = melt(d, l(p), 6);
    for (const l of ends) d = melt(d, l(p), 2.4);
    return d;
  };
  /** Which way it is combed there, and how far across the lock. */
  f.comb = (p, n) => {
    // Every lock that is near has a say, or the shine breaks where they meet.
    const near = [...mass, ...ends].map((l) => [l(p), l]).filter(([v]) => v < 9);
    const least = Math.min(...near.map(([v]) => v), 9);
    let way = [0, -0.01, 0.001];
    let shift = 0;
    let sum = 1e-6;
    for (const [v, l] of near) {
      const w = Math.exp((least - v) / 1.3);
      const t = l.nearest(p);
      const u = norm(V.sub(l.at(Math.min(1, t + 0.06)), l.at(Math.max(0, t - 0.06))));
      const across = [u[1] * n[2] - u[2] * n[1], u[2] * n[0] - u[0] * n[2], u[0] * n[1] - u[1] * n[0]];
      way = V.add(way, V.mul(u, w));
      shift += w * V.dot(V.sub(p, l.at(t)), across);
      sum += w;
    }
    return [norm(way), shift / sum];
  };
  return f;
})();
/** Two numbers for a direction. */
const oct = (v) => {
  const l = Math.abs(v[0]) + Math.abs(v[1]) + Math.abs(v[2]);
  let [x, y] = [v[0] / l, v[1] / l];
  if (v[2] < 0) [x, y] = [(1 - Math.abs(y)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (y >= 0 ? 1 : -1)];
  return [x * 127 + 128, y * 127 + 128];
};
/** Hair has no colour of its own in the mesh: which way it lies, and where
    across the lock it is, are what the light needs. */
const strand = (way, across) => [...oct(way), clamp(128 + across * 9, 0, 255)];

// ---- clothes
const CLOTH = hex("#3f475a");
const CLOTH_2 = hex("#535d74");
const sleeve = (() => {
  const cloth = rod(SHOULDER, V.add(ELBOW, V.mul(D, 4)), 13, 11.8);
  const roll = frame(V.add(ELBOW, V.mul(D, 6)), D, [-D[1], D[0], 0], [0, 0, 1]);
  return {
    cloth,
    cuff: (p) => {
      const q = roll(p);
      const r = Math.hypot(q[1], q[2]);
      return Math.hypot(Math.max(Math.abs(q[0]) - 2.6, 0), Math.max(Math.abs(r - 10) - 0.9, 0)) - 2.2;
    },
    end: (p) => roll(p)[0],
    r: (p) => Math.hypot(roll(p)[1], roll(p)[2]),
  };
})();
const shirt = (p0) => {
  const p = [Math.abs(p0[0]), p0[1], p0[2]];
  let d = melt(bodice(p), sleeve.cloth(p), 9);
  // Cloth pulls: at the elbow, under the arm, across the middle.
  const e = V.dot(V.sub(p, ELBOW), D);
  if (p[0] > 34) d += Math.sin(e * 0.75) * 0.55 * step(e, -16, -4) * step(p[2], 4, -8);
  else d += Math.sin((p0[1] + p0[0] * 0.55) * 0.42) * 0.7 * step(p0[1], 112, 84) * step(Math.abs(p0[0]), 5, 16);
  if (p0[2] > 0) {
    d -= 0.8 * step(Math.abs(p0[0]), 4.2, 3.2);
    const q = Math.max(Math.abs(p0[0] - 15) - 7.5, Math.abs(p0[1] - 121) - 8);
    d -= 0.9 * step(q, 0.6, -0.4) * step(p0[2], 4, 10);
  }
  // The hem, longer front and back; and open at the neck.
  d = both(d, 72.5 + Math.abs(p0[0]) * 0.13 - p[1], 3);
  d = both(d, sleeve.end(p) - 5, 2);
  d = cut(d, egg([0, 160, 2], [13.5, 15, 13])(p0), 2);
  const v = Math.max(Math.abs(p0[0]) - (p0[1] - 133) * 0.52, 6 - p0[2]) * 0.86;
  d = cut(d, v, 1.5);
  return d;
};
const cuffs = sides(sleeve.cuff);
const collar = (p0) => {
  const p = [Math.abs(p0[0]), p0[1], p0[2]];
  // A band that stands round his neck, and two points that fold over in front.
  const r = Math.hypot(p[0] / 1.04, p[2] + 1);
  const rise = 153 - Math.max(0, p[2]) * 0.24;
  const band = Math.hypot(Math.max(Math.abs(p[1] - rise) - 4.5, 0), Math.abs(r - 15.8 - (rise - p[1]) * 0.32)) - 1.8;
  const open = p[0] - 3 + Math.min(0, 9 - p[2]);
  const q = frame([10.6, 146.5, 15.2], norm([0.55, -0.72, 0.32]), norm([0.05, 0.42, 0.9]), norm([0.83, 0.53, -0.28]))(p);
  const flap = box([0, 0, 0], [9.8, 1.5, 6.2 - Math.max(0, q[0]) * 0.32], 1.3)(q);
  return melt(both(band, -open, 1.5), flap, 2.5);
};
const buttons = [131, 117, 103, 89].map((y) => {
  let z = 40;
  for (let i = 0; i < 50; i++) z -= shirt([0, y, z]) * 0.8;
  return egg([0, y, z + 0.1], [2.1, 2.1, 1.1]);
});

const DENIM = hex("#6684ad");
const DENIM_2 = hex("#9db8dc");
const jeans = sides((p) => {
  let d = melt(egg([0, 85, 0], [25, 15, 17.5])(p), melt(rod(HIP, KNEE, 13, 11.2)(p), rod(KNEE, [13, 15, 0], 11.2, 10.8)(p), 3), 7);
  d += Math.sin(p[1] * 0.62 + p[0] * 0.2) * 0.55 * (step(p[1], 40, 24) + step(Math.abs(p[1] - 47), 9, 0) * step(p[2], 2, -6));
  // Two legs, and air between them, or they are one when he walks.
  d = both(d, 2.6 - p[0] + Math.max(0, p[1] - 60) * 0.4, 2);
  return both(d, 14 - p[1], 1.5);
});
const turnups = sides((p) => {
  const r = Math.hypot(p[0] - 13, p[2]);
  return both(Math.hypot(Math.max(Math.abs(p[1] - 16) - 2.6, 0), Math.max(Math.abs(r - 10.4) - 0.6, 0)) - 1.7, 2.8 - p[0], 1);
});

/* Turned out a little. In a foot's own terms: across, up, and forward. */
const S = Math.sin(0.36);
const C = Math.cos(0.36);
const foot = (p) => {
  const x = p[0] - ANKLE[0];
  return [x * C - p[2] * S, p[1], x * S + p[2] * C];
};
const shoe = sides((p) => {
  const q = foot(p);
  let d = melt(egg([0, 7, 9], [9, 8.5, 15.5])(q), egg([0, 9, -3], [8.6, 10, 9.5])(q), 7);
  d = melt(d, egg([0, 12, 9], [5.5, 5, 8])(q), 5);
  d = both(d, 3 - q[1], 1.5);
  return cut(d, rod([0, 14, -1], [0, 26, -1], 7, 8)(q), 2);
});
const sole = sides((p) => {
  const q = foot(p);
  const l = Math.hypot(Math.max(Math.abs(q[0]) - 0.6, 0) / 9.9, (q[2] - 5.2) / 19.6);
  return Math.max((l - 1) * 9.9, Math.abs(q[1] - 2.7) - 1.6) - 1.2;
});
const tab = sides((p) => {
  const q = foot(p);
  return box([0, 11.5, -11.6], [2.9, 4.6, 1.6], 1.2)(q);
});
const laces = sides((p) => {
  const q = foot(p);
  let d = 1e3;
  for (const [y, z] of [[16.300, 8.500], [15, 12.500], [13, 16.300]]) d = Math.min(d, rod([-4.4, y - 1.5, z + 0.6], [4.4, y - 1.500, z + 0.6], 1.15)(q));
  return d;
});

const everything = [skull, neck, arms, hair, shirt, cuffs, collar, jeans, turnups, shoe, sole];
const world = (p) => everything.reduce((d, f) => Math.min(d, f(p)), 1e3);

const { verts, tris, put, slope, sculpt, tube, dome, lathe, part, pack } = workshop(world);

const side = (p) => (p[0] >= 0 ? 1 : 2);
const bend = (t, a, m, b) => (t < 0 ? [a, m, step(t, -1, 0)] : [m, b, step(t, 0, 1)]);

part("head", () =>
  sculpt(skull, [-52, 156, -48], [52, 268, 52], 2.75, (p, n) => {
    let c = SKIN;
    if (p[2] > 0) {
      const x = Math.abs(p[0]);
      // Where he shaves: over his lip, his chin, and round his jaw.
      const chin = step(p[1], 183, 176) * step(x, 38, 14) * step(p[2], 2, 16);
      const lip = step(Math.abs(p[1] - 194.5), 4.5, 1.5) * step(x, 17, 9) * step(p[2], 20, 30);
      c = tint(c, BEARD, 0.36 * chin + 0.4 * lip);
      c = tint(c, WARM, 0.45 * step(Math.hypot((x - 23) / 11, (p[1] - 200) / 8), 1, 0));
      c = tint(c, WARM, 0.45 * step(Math.hypot(x / 10, (p[1] - 202) / 6, (p[2] - 43) / 8), 1, 0));
      // Under his eyes, and inside his nose.
      c = tint(c, BEARD, 0.2 * step(Math.hypot((x - 16) / 10, (p[1] - 207) / 4), 1, 0));
      if (n[1] < -0.55 && p[2] > 34 && p[1] < 202) c = tint(c, hex("#5a3428"), 0.55 * step(Math.hypot((x - 5) / 3, (p[2] - 40.5) / 3), 1.1, 0.3));
    }
    c = tint(c, WARM, 0.4 * step(Math.abs(p[0]), 40, 45));
    // Clipped close at the back of his neck.
    if (p[2] < 6) c = tint(c, HAIR, 0.75 * step(p[1], 186, 206) * step(p[2], 4, -10));
    return [c, M.skin, B.head];
  }),
);
part("neck", () => sculpt(neck, [-24, 120, -20], [24, 180, 18], 4, (p) => [SKIN, M.skin, B.chest, B.head, step(p[1], 146, 168)]));
part("arms", () =>
  sculpt(arms, [-122, 58, -14], [122, 132, 22], 2.35, (p) => {
    const s = side(p);
    const a = [Math.abs(p[0]), p[1], p[2]];
    const q = HAND(a);
    const e = V.dot(V.sub(a, ELBOW), D);
    const c = tint(SKIN, WARM, 0.45 * step(q[0], 14, 34) + 0.12 * step(q[0], 0, 10));
    const id = (n) => B[`${n}${s}`];
    if (q[0] < 0) return [c, M.skin, ...(e < 9 ? bend(e / 9, id("upper"), id("elbow"), id("fore")) : [id("fore"), id("hand"), step(q[0], -8, 0) * 0.6])];
    if (q[2] > 7.6 + Math.max(0, q[0] - 15) * 0.5 && q[0] > 3 && q[0] < 20) return [c, M.skin, id("hand"), id("thumb"), step(q[2], 6.5, 10.5)];
    if (q[0] < 22) return [c, M.skin, id("hand"), id("fingers"), step(q[0], 15.5, 20.5)];
    return [c, M.skin, id("fingers"), id("tips"), step(q[0], 23, 27)];
  }),
);
part("hair", () =>
  sculpt(hair, [-66, 176, -64], [66, 300, 66], 2.75, (p, n) =>
    [strand(...hair.comb(p, n)), M.hair, B.head, B.hair, step(p[1], 258, 286) * 0.8 + step(p[2], 28, 48) * step(p[1], 258, 226) * 0.22]),
);
const wear = (p) => {
  const s = side(p);
  const a = [Math.abs(p[0]), p[1], p[2]];
  const e = V.dot(V.sub(a, ELBOW), D);
  if (e > -11 && a[0] > 40) return bend(e / 11, B[`upper${s}`], B[`elbow${s}`], B[`fore${s}`]);
  const u = V.dot(V.sub(a, SHOULDER), D);
  const far = Math.hypot(...V.sub(V.sub(a, SHOULDER), V.mul(D, u)));
  const t = step(u, -7, 13) * step(a[0], 19, 31) * step(far, 23, 13);
  if (t > 0.002) return [B.chest, B[`upper${s}`], t];
  return [B.hips, B.chest, step(p[1], 88, 122)];
};
part("shirt", () => sculpt(shirt, [-74, 66, -24], [74, 160, 26], 3.1, (p) => [CLOTH, M.cloth, ...wear(p)]));
part("cuffs", () => sculpt(cuffs, [-76, 96, -16], [76, 132, 16], 2.5, (p) => [CLOTH_2, M.cloth, B[`fore${side(p)}`]]));
part("collar", () => sculpt(collar, [-28, 130, -22], [28, 164, 28], 2.1, () => [CLOTH_2, M.cloth, B.chest]));
part("buttons", () => buttons.forEach((f, i) => sculpt(f, [-3, 86 + (3 - i) * 14, 8], [3, 92 + (3 - i) * 14, 30], 1.2, () => [hex("#dfe4ee"), M.gloss, B.hips, B.chest, step(89 + (3 - i) * 14, 88, 122)])));
const legs = (p) => {
  const s = side(p);
  const e = KNEE[1] - p[1];
  if (e > -10) return bend(e / 10, B[`thigh${s}`], B[`knee${s}`], B[`shin${s}`]);
  return [B.hips, B[`thigh${s}`], step(p[1], 84, 66) * step(Math.abs(p[0]), 0, 7)];
};
part("jeans", () => sculpt(jeans, [-30, 10, -22], [30, 104, 22], 3.2, (p) => [tint(DENIM, DENIM_2, 0.35 * step(Math.abs(p[1] - 52), 16, 0) * step(p[2], 2, 12)), M.cloth, ...legs(p)]));
part("turnups", () => sculpt(turnups, [-28, 9, -16], [28, 23, 16], 2.6, (p) => [DENIM_2, M.cloth, B[`shin${side(p)}`]]));
const onFoot = (rgb, mat) => (p) => [rgb, mat, B[`foot${side(p)}`]];
part("shoes", () => sculpt(shoe, [-36, 0, -18], [36, 22, 32], 2.6, onFoot(hex("#fbf5ea"), M.rubber)));
part("soles", () => sculpt(sole, [-36, -2, -20], [36, 8, 32], 2.5, onFoot(hex("#e9dfcc"), M.rubber)));
part("tabs", () => sculpt(tab, [-26, 5, -18], [26, 18, -4], 1.8, onFoot(hex("#ff8536"), M.rubber)));
part("laces", () => sculpt(laces, [-30, 10, 2], [30, 18, 24], 1.35, onFoot(hex("#d2c6b2"), M.cloth)));

// ---- his face
const EYE_R = 9.4;
const eyes = [1, -1].map((m) => [m * EYES[0], EYES[1], front(m * EYES[0], EYES[1]) - 6.2]);
/** Half a shell round an eye, tipped forward by `a`: a lid that does not move. */
const lower = (c, r, a, paint) => {
  const from = verts.length;
  const first = tris.length;
  dome([0, 0, 0], r, 0, Math.PI / 2, 8, 22, true, paint, 0.85);
  for (let i = from; i < verts.length; i++) {
    const v = verts[i];
    const spin = ([x, y, z]) => [x, -y * Math.cos(a) - z * Math.sin(a), z * Math.cos(a) - y * Math.sin(a)];
    v.p = V.add(c, spin(v.p));
    v.n = spin(v.n);
  }
  for (let i = first; i < tris.length; i += 3) [tris[i + 1], tris[i + 2]] = [tris[i + 2], tris[i + 1]];
};
part("eyes", () =>
  eyes.forEach((c, i) => {
    const s = i + 1;
    const lidded = tint(SKIN, BEARD, 0.16);
    dome(c, EYE_R, 0, 2, 7, 18, false, () => [hex("#f4ece2"), M.eye, B.head], 0.9);
    dome(c, EYE_R + 0.2, 0, 0.56, 4, 18, false, (t) => [tint(hex("#0d0909"), hex("#33201a"), step(t, 0.5, 0.95)), M.eye, B[`eye${s}`]]);
    const g = norm([-0.2, 0.2, 1]);
    dome(V.add(c, V.mul(g, EYE_R - 1.1)), 1.7, 0, 1.3, 2, 8, false, () => [[255, 255, 255], M.eye, B[`eye${s}`]]);
    // A lid that turns down over it, with lashes along its edge, and one that waits.
    dome(c, EYE_R + 0.8, 0, Math.PI / 2, 10, 24, true, (t) => [t > 0.86 ? hex("#1d1413") : lidded, M.skin, B[`lid${s}`]], 0.8);
    lower(c, EYE_R + 0.6, 0.47, (t) => [t > 0.93 ? tint(lidded, hex("#3a2420"), 0.55) : lidded, M.skin, B.head]);
  }),
);
part("brows", () =>
  [1, -1].forEach((m, i) => {
    const path = [];
    for (let t = 0; t <= 9; t++) {
      const x = m * mix(7.5, 30, t / 9);
      const y = 231.4 - (t / 9) * 2.6 + Math.sin((t / 9) * Math.PI) * 1.7;
      path.push([x, y, front(x, y) - 0.5]);
    }
    tube(path, (t) => 2.45 * (0.6 + 0.4 * Math.sin(Math.min(1, t * 1.6 + 0.3) * Math.PI * 0.62)) * (t > 0.95 ? 0.35 : 1), 7, false, () => [strand([m, 0.1, 0], 0), M.hair, B[`brow${i + 1}`]]);
  }),
);
const GZ = Math.max(...eyes.map((e) => e[2])) + EYE_R + 4.6;
const LX = 19.9;
const LY = 214.5;
const rim = (m, n = 44) => {
  const out = [];
  for (let i = 0; i < n; i++) {
    const q = (i / n) * Math.PI * 2;
    // Square along the top and round along the bottom.
    const e = Math.sin(q) > 0 ? 3.7 : 2.7;
    const k = (Math.abs(Math.cos(q)) ** e + Math.abs(Math.sin(q)) ** e) ** (-1 / e);
    const x = Math.cos(q) * k * 15.4;
    const y = Math.sin(q) * k * 11.6;
    const xx = LX + x * (1 + y * 0.005);
    out.push([m * xx, LY + y, GZ - (Math.max(0, xx - 14) ** 2) * 0.014]);
  }
  return out;
};
const STEEL = hex("#7f8691");
const DARK = hex("#2b2d34");
part("glasses", () => {
  const on = (c) => [tint(STEEL, DARK, 0.85 * step(c[1], LY + 5, LY + 10) * step(Math.abs(c[0]), 26, 12)), M.metal, B.head];
  for (const m of [1, -1]) {
    tube(rim(m), 0.82, 6, true, on);
    const z = GZ - 6;
    tube([[m * 35.2, LY + 7, z], [m * 38, LY + 7, z - 3], [m * 40.5, LY + 6, 20], [m * 42, LY + 4, 2]], 1.05, 6, false, on);
  }
  tube([-1, -0.6, 0, 0.6, 1].map((t) => [t * 5.2, LY + 6 + (1 - t * t) * 1.8, GZ + (1 - t * t) * 0.8]), 1.15, 7, false, on);
});

// ---- the pen. Its point is at 0 and it runs back along -x.
const ORANGE = hex("#ff8536");
part("pen", () => {
  const at = (x) => (x < -100 ? B.tail : B.pen);
  lathe([[-224, 0], [-224, 4], [-222.500, 6], [-220, 6.8], [-120, 7.6], [-90, 7.8], [-58, 8.2]], 18, (x) => [ORANGE, M.gloss, at(x)]);
  lathe([[-59, 8.2], [-58.500, 9.6], [-56, 10], [-49, 10], [-46.500, 9.4], [-46, 0]], 18, () => [hex("#c9c6bd"), M.metal, B.pen]);
  const nib = (p) => {
    const w = p[0] > -28 ? mix(0.6, 15.5, step(-p[0], 0, 34)) : mix(15.500, 9, step(-p[0], 28, 48));
    const flat = Math.max(Math.abs(p[1]) - w, p[0], -48 - p[0]);
    let d = both(flat * 0.8, Math.abs(p[2] - (1 - (p[1] / 16) ** 2) * 2.4) - 2.4, 2);
    d = cut(d, Math.hypot(p[0] + 27, p[1]) - 3, 0.8);
    return cut(d, Math.max(Math.abs(p[1]) - 0.7, 27 + p[0] > 0 ? 1.4 - p[2] : 9), 0.5);
  };
  sculpt(nib, [-52, -19, -4], [3, 19, 9], 1.7, () => [hex("#fff6e4"), M.gloss, B.pen]);
});

// ---- the lenses, and the patch of face his mouth is painted on: drawn after
const opaque = tris.length;
part("lenses", () => {
  for (const m of [1, -1]) {
    const loop = rim(m, 28);
    const c = put([m * LX, LY, GZ + 0.9], [0, 0, 1], 1, [0, 0, 0], 7, B.head);
    const ids = loop.map((p) => put(p, norm([(p[0] - m * LX) * 0.02, (p[1] - LY) * 0.02, 1]), 1, [128 + (p[0] - m * LX) * 6, 128 + (p[1] - LY) * 6, 0], 7, B.head));
    verts[c].rgb = [128, 128, 0];
    ids.forEach((a, i) => tris.push(...(m > 0 ? [c, a, ids[(i + 1) % ids.length]] : [c, ids[(i + 1) % ids.length], a])));
  }
});
const lenses = tris.length;
part("mouth", () => {
  const N = 18;
  const base = verts.length;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const x = mix(-22, 22, i / N);
    const y = mix(172, 202, j / N);
    const p = [x, y, front(x, y)];
    const n = slope(skull, p);
    put(V.add(p, V.mul(n, 0.45)), n, 1, [(i / N) * 255, (j / N) * 255, 0], 8, B.head);
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = base + j * (N + 1) + i;
    tris.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1);
  }
});

const { zip, ...size } = pack(opaque, lenses);
writeFileSync(OUT, zip);
console.log({ ...size, file: zip.length, eyes, brow: front(18, 230) });
