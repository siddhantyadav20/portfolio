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
import { gzipSync } from "node:zlib";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../../public/media/draft-home/figure.bin", import.meta.url));

// ---- the skeleton, in the order rig.ts has it
const B = { hips: 0, chest: 1, head: 2, hair: 3 };
["upper", "elbow", "fore", "hand", "fingers", "tips", "thumb"].forEach((n, i) => (B[`${n}1`] = 4 + i) && (B[`${n}2`] = 11 + i));
["thigh", "knee", "shin", "foot"].forEach((n, i) => (B[`${n}1`] = 18 + i) && (B[`${n}2`] = 22 + i));
["eye", "lid", "brow"].forEach((n, i) => (B[`${n}1`] = 26 + i) && (B[`${n}2`] = 29 + i));
B.pen = 32;
B.tail = 33;

// ---- arithmetic
const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
};
const norm = (a) => V.mul(a, 1 / (V.len(a) || 1));
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const step = (v, a, b) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const tint = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

// ---- shapes
const ball = (c, r) => (p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) - r;
const egg = (c, r) => (p) => {
  const q = [(p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]];
  const k0 = V.len(q);
  const k1 = V.len([q[0] / r[0], q[1] / r[1], q[2] / r[2]]);
  return k1 ? (k0 * (k0 - 1)) / k1 : -Math.min(...r);
};
/** Round-ended, and as wide at each end as you like. */
const rod = (a, b, r1, r2 = r1) => {
  const ab = V.sub(b, a);
  const l2 = V.dot(ab, ab);
  return (p) => {
    const t = clamp(((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / l2);
    return Math.hypot(p[0] - a[0] - ab[0] * t, p[1] - a[1] - ab[1] * t, p[2] - a[2] - ab[2] * t) - mix(r1, r2, t);
  };
};
const box = (c, h, r) => (p) => {
  const q = [0, 1, 2].map((i) => Math.abs(p[i] - c[i]) - h[i] + r);
  return Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(Math.max(...q), 0) - r;
};
/** A lock of hair: bends once and comes to a point. Measured from the curve
    itself and not from pieces of it, or the light shows up every joint. */
const lock = (a, m, b, r1, r2) => {
  const at = (t) => [0, 1, 2].map((i) => (1 - t) ** 2 * a[i] + 2 * t * (1 - t) * m[i] + t * t * b[i]);
  const thick = (t) => mix(r1, r2, t * t * (1.6 - 0.6 * t)) * (0.8 + 0.2 * Math.sin(Math.min(1, t * 1.8 + 0.2) * Math.PI * 0.5));
  const mid = at(0.5);
  const wide = Math.max(V.len(V.sub(a, mid)), V.len(V.sub(b, mid))) + r1 + 2;
  const marks = Array.from({ length: 10 }, (_, i) => at(i / 9));
  const nearest = (p) => {
    let k = 0;
    let e = 1e9;
    for (let i = 0; i < 10; i++) {
      const q = (p[0] - marks[i][0]) ** 2 + (p[1] - marks[i][1]) ** 2 + (p[2] - marks[i][2]) ** 2;
      if (q < e) [e, k] = [q, i];
    }
    let t = k / 9;
    for (let h = 1 / 18; h > 0.004; h *= 0.5) {
      const d = (u) => V.len(V.sub(p, at(clamp(u))));
      const [x, y, z] = [d(t - h), d(t), d(t + h)];
      if (x < y && x < z) t = clamp(t - h);
      else if (z < y) t = clamp(t + h);
    }
    return t;
  };
  const f = (p) => {
    const near = V.len(V.sub(p, mid)) - wide;
    if (near > 12) return near;
    const t = nearest(p);
    return V.len(V.sub(p, at(t))) - thick(t);
  };
  f.at = at;
  f.nearest = nearest;
  return f;
};
const melt = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const cut = (a, b, k) => -melt(-a, b, k);
const both = (a, b, k) => -melt(-a, -b, k);
const all = (fs, k) => (p) => fs.reduce((d, f) => melt(d, f(p), k), 1e3);
const sides = (f) => (p) => f([Math.abs(p[0]), p[1], p[2]]);
/** In a limb's own terms: along it, off its back, across it. */
const frame = (o, x, y, z) => (p) => {
  const q = V.sub(p, o);
  return [V.dot(q, x), V.dot(q, y), V.dot(q, z)];
};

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
const bodice = all([egg([0, 131, -1], [31, 27, 19.5]), egg([0, 98, 0], [29.5, 40, 19.5]), rod([-22, 143, -1], [22, 143, -1], 10.5)], 12);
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

// ================================================================ meshes
const verts = [];
const tris = [];
/** Shared by everything: where, which way, how dark, what colour, what of, and which bones. */
const put = (p, n, ao, rgb, mat, b1, b2 = b1, w = 0) => verts.push({ p, n, ao, rgb, mat, b1, b2, w }) - 1;

const slope = (f, p, e = 0.35) =>
  norm([
    f([p[0] + e, p[1], p[2]]) - f([p[0] - e, p[1], p[2]]),
    f([p[0], p[1] + e, p[2]]) - f([p[0], p[1] - e, p[2]]),
    f([p[0], p[1], p[2] + e]) - f([p[0], p[1], p[2] - e]),
  ]);
/** How much of the sky a place can see. */
const shade = (p, n) => {
  let dark = 0;
  let k = 0.5;
  for (const r of [2.5, 6, 12, 22, 36]) {
    dark += (k * Math.max(0, r - world(V.add(p, V.mul(n, r))))) / r;
    k *= 0.72;
  }
  return clamp(1 - dark * 0.78, 0.12, 1);
};

/** Naive surface nets: a corner in every cell the surface goes through. */
function sculpt(f, from0, to0, h, paint) {
  // Room to close: a surface right at the edge of the box is a hole.
  const lo = from0.map((v) => v - h * 2);
  const hi = to0.map((v) => v + h * 2);
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / h) + 1);
  const at = (i, j, k) => (k * n[1] + j) * n[0] + i;
  const g = new Float32Array(n[0] * n[1] * n[2]).fill(9);
  // Blocks that are nowhere near it are not looked into.
  const S = 5;
  for (let k = 0; k < n[2]; k += S) for (let j = 0; j < n[1]; j += S) for (let i = 0; i < n[0]; i += S) {
    const c = [lo[0] + (i + 2) * h, lo[1] + (j + 2) * h, lo[2] + (k + 2) * h];
    if (Math.abs(f(c)) > h * S * 1.8 + 3) {
      const v = f(c);
      for (let c2 = k; c2 < Math.min(n[2], k + S); c2++) for (let b = j; b < Math.min(n[1], j + S); b++) for (let a = i; a < Math.min(n[0], i + S); a++) g[at(a, b, c2)] = v;
      continue;
    }
    for (let c2 = k; c2 < Math.min(n[2], k + S); c2++) for (let b = j; b < Math.min(n[1], j + S); b++) for (let a = i; a < Math.min(n[0], i + S); a++)
      g[at(a, b, c2)] = f([lo[0] + a * h, lo[1] + b * h, lo[2] + c2 * h]);
  }
  const id = new Int32Array(g.length).fill(-1);
  const from = verts.length;
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let s = [0, 0, 0];
    let count = 0;
    const v = [];
    for (let c = 0; c < 8; c++) v.push(g[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))]);
    if (v.every((x) => x > 0) || v.every((x) => x <= 0)) continue;
    for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) {
      const b = a | bit;
      if (b === a || v[a] > 0 === v[b] > 0) continue;
      const t = v[a] / (v[a] - v[b]);
      const q = [a & 1, (a >> 1) & 1, a >> 2];
      q[bit >> 1] = t;
      s = V.add(s, q);
      count++;
    }
    let p = V.add([lo[0] + i * h, lo[1] + j * h, lo[2] + k * h], V.mul(s, h / count));
    for (let r = 0; r < 3; r++) p = V.sub(p, V.mul(slope(f, p), clamp(f(p), -h * 0.5, h * 0.5) * 0.8));
    const nn = slope(f, p);
    id[at(i, j, k)] = put(p, nn, shade(p, nn), ...paint(p, nn));
  }
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    const l = (x, y) => V.len(V.sub(verts[x].p, verts[y].p));
    const t = l(a, c) < l(b, d) ? [a, b, c, a, c, d] : [a, b, d, b, c, d];
    tris.push(...(flip ? [t[0], t[2], t[1], t[3], t[5], t[4]] : t));
  };
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const o = g[at(i, j, k)] > 0;
    if (o !== g[at(i + 1, j, k)] > 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], o);
    if (o !== g[at(i, j + 1, k)] > 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], o);
    if (o !== g[at(i, j, k + 1)] > 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], o);
  }
  return verts.length - from;
}

/** Round a path, `r` thick. */
function tube(path, r, seg, closed, paint, ao = 0.9) {
  const base = verts.length;
  const n = path.length;
  path.forEach((c, i) => {
    const a = path[closed ? (i + n - 1) % n : Math.max(0, i - 1)];
    const b = path[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const t = norm(V.sub(b, a));
    const u = norm(V.sub([0.02, 0.05, 1], V.mul(t, V.dot([0.02, 0.05, 1], t))));
    const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
    const rr = typeof r === "function" ? r(i / (n - 1)) : r;
    for (let s = 0; s < seg; s++) {
      const q = (s / seg) * Math.PI * 2;
      const nn = V.add(V.mul(u, Math.cos(q)), V.mul(w, Math.sin(q)));
      put(V.add(c, V.mul(nn, rr)), nn, ao, ...paint(c, i / (n - 1)));
    }
  });
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let s = 0; s < seg; s++) {
    const a = base + i * seg + s;
    const b = base + i * seg + ((s + 1) % seg);
    const c = base + ((i + 1) % n) * seg + s;
    const d = base + ((i + 1) % n) * seg + ((s + 1) % seg);
    tris.push(a, b, c, b, d, c);
  }
}

/** Part of a ball: rings from the pole at `a` to `b`, about `axis` z or y. */
function dome(c, r, a, b, rings, seg, up, paint, ao = 1) {
  const base = verts.length;
  for (let i = 0; i <= rings; i++) for (let s = 0; s < seg; s++) {
    const t = mix(a, b, i / rings);
    const q = (s / seg) * Math.PI * 2;
    const l = [Math.sin(t) * Math.cos(q), Math.sin(t) * Math.sin(q), Math.cos(t)];
    const n = up ? [l[0], l[2], -l[1]] : l;
    put(V.add(c, V.mul(n, r)), n, ao, ...paint(i / rings, n));
  }
  for (let i = 0; i < rings; i++) for (let s = 0; s < seg; s++) {
    const p = base + i * seg + s;
    const q = base + i * seg + ((s + 1) % seg);
    tris.push(p, p + seg, q, q, p + seg, q + seg);
  }
}

/** Turned on a lathe, along x. */
function lathe(profile, seg, paint) {
  const base = verts.length;
  profile.forEach(([x, r], i) => {
    const [x0, r0] = profile[Math.max(0, i - 1)];
    const [x1, r1] = profile[Math.min(profile.length - 1, i + 1)];
    const n2 = norm([-(r1 - r0), x1 - x0, 0]);
    for (let s = 0; s < seg; s++) {
      const q = (s / seg) * Math.PI * 2;
      put([x, Math.cos(q) * r, Math.sin(q) * r], norm([n2[0], n2[1] * Math.cos(q), n2[1] * Math.sin(q)]), 1, ...paint(x));
    }
  });
  for (let i = 0; i < profile.length - 1; i++) for (let s = 0; s < seg; s++) {
    const a = base + i * seg + s;
    const b = base + i * seg + ((s + 1) % seg);
    tris.push(a, b, a + seg, b, b + seg, a + seg);
  }
}

// What things are made of, for the light. See the shader.
const M = { skin: 0, hair: 1, cloth: 2, rubber: 3, gloss: 4, metal: 5, eye: 6 };
const side = (p) => (p[0] >= 0 ? 1 : 2);
const bend = (t, a, m, b) => (t < 0 ? [a, m, step(t, -1, 0)] : [m, b, step(t, 0, 1)]);

const count = {};
const part = (name, fn) => {
  const v = verts.length;
  fn();
  count[name] = verts.length - v;
};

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

// ================================================================ packing
/* Corners first in the order the triangles meet them, so that both the numbers
   and the gaps between them are small and squeeze well. */
const order = new Map();
const flat = [];
for (const t of tris) {
  if (!order.has(t)) {
    order.set(t, flat.length);
    flat.push(verts[t]);
  }
}
const n = flat.length;
if (n > 65535) throw new Error(`${n} corners`);
const head = new Uint32Array([n, tris.length, opaque, lenses]);
const pos = new Int16Array(n * 3);
const planes = Array.from({ length: 11 }, () => new Uint8Array(n));
flat.forEach((v, i) => {
  v.p.forEach((c, a) => (pos[a * n + i] = Math.round(c * 100)));
  const l = Math.abs(v.n[0]) + Math.abs(v.n[1]) + Math.abs(v.n[2]);
  let x = v.n[0] / l;
  let y = v.n[1] / l;
  if (v.n[2] < 0) [x, y] = [(1 - Math.abs(y)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (y >= 0 ? 1 : -1)];
  const byte = (c) => clamp(Math.round(c), 0, 255);
  [byte(x * 127 + 128), byte(y * 127 + 128), byte(v.ao * 255), ...v.rgb.map(byte), v.mat, v.b1, v.b2, byte(v.w * 255)].forEach((c, a) => (planes[a][i] = c));
});
// Differences, not positions.
const dp = new Int16Array(n * 3);
for (let a = 0; a < 3; a++) for (let i = 0; i < n; i++) dp[a * n + i] = pos[a * n + i] - (i ? pos[a * n + i - 1] : 0);
const lohi = new Uint8Array(n * 6);
dp.forEach((v, i) => {
  const z = (v << 1) ^ (v >> 15);
  lohi[i] = z & 255;
  lohi[n * 3 + i] = (z >> 8) & 255;
});
/* An index is almost always the newest corner or one near it. */
const idx = new Uint8Array(tris.length * 2);
let newest = 0;
tris.forEach((t, i) => {
  const c = order.get(t);
  const back = newest - c;
  if (back === 0) newest++;
  idx[i] = back & 255;
  idx[tris.length + i] = back >> 8;
});
const raw = Buffer.concat([head, lohi, ...planes.slice(0, 10), idx].map((a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength)));
const zip = gzipSync(raw, { level: 9 });
writeFileSync(OUT, zip);
console.log(count, { corners: n, triangles: tris.length / 3, bytes: raw.length, file: zip.length, eyes, brow: front(18, 230) });
