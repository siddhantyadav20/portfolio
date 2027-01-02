/**
 * What the designer is sculpted with, and what he wears: shapes that melt into
 * one another, the nets that turn them into meshes, and the packing that
 * studio.ts undoes.
 */
import { gzipSync } from "node:zlib";

// ---- arithmetic
export const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
};
export const norm = (a) => V.mul(a, 1 / (V.len(a) || 1));
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const step = (v, a, b) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const tint = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

// ---- shapes
export const ball = (c, r) => (p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) - r;
export const egg = (c, r) => (p) => {
  const q = [(p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]];
  const k0 = V.len(q);
  const k1 = V.len([q[0] / r[0], q[1] / r[1], q[2] / r[2]]);
  return k1 ? (k0 * (k0 - 1)) / k1 : -Math.min(...r);
};
/** Round-ended, and as wide at each end as you like. */
export const rod = (a, b, r1, r2 = r1) => {
  const ab = V.sub(b, a);
  const l2 = V.dot(ab, ab);
  return (p) => {
    const t = clamp(((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / l2);
    return Math.hypot(p[0] - a[0] - ab[0] * t, p[1] - a[1] - ab[1] * t, p[2] - a[2] - ab[2] * t) - mix(r1, r2, t);
  };
};
export const box = (c, h, r) => (p) => {
  const q = [0, 1, 2].map((i) => Math.abs(p[i] - c[i]) - h[i] + r);
  return Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(Math.max(...q), 0) - r;
};
/** A lock of hair: bends once and comes to a point. Measured from the curve
    itself and not from pieces of it, or the light shows up every joint. */
export const lock = (a, m, b, r1, r2) => {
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
export const melt = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
export const cut = (a, b, k) => -melt(-a, b, k);
export const both = (a, b, k) => -melt(-a, -b, k);
export const all = (fs, k) => (p) => fs.reduce((d, f) => melt(d, f(p), k), 1e3);
export const sides = (f) => (p) => f([Math.abs(p[0]), p[1], p[2]]);
/** And back out of them. */
export const out = (o, x, y, z) => (q) => V.add(o, V.add(V.add(V.mul(x, q[0]), V.mul(y, q[1])), V.mul(z, q[2])));
/** In a limb's own terms: along it, off its back, across it. */
export const frame = (o, x, y, z) => (p) => {
  const q = V.sub(p, o);
  return [V.dot(q, x), V.dot(q, y), V.dot(q, z)];
};

/** His middle, without the folds: the shirt is cut from it, and the vest over that. */
export const bodice = all([egg([0, 131, -1], [31, 27, 19.5]), egg([0, 98, 0], [29.5, 40, 19.5]), rod([-22, 143, -1], [22, 143, -1], 10.5)], 12);

// What things are made of, for the light. See the shader in studio.ts.
export const M = { skin: 0, hair: 1, cloth: 2, rubber: 3, gloss: 4, metal: 5, eye: 6, beam: 9 };

/** Somewhere to put the meshes of one file. `world` is everything that can
    throw a shade on anything else in it. */
export function workshop(world) {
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

  /** A box with its edges taken off: `h` half as big, `f` a `frame` turned inside out
      (from its own terms to where it is). Few corners, and straight. */
  function block(f, h, r, paint) {
    const at = (i) => [-h[i], -h[i] + r * 0.29, -h[i] + r, h[i] - r, h[i] - r * 0.29, h[i]];
    const o = f([0, 0, 0]);
    for (let a = 0; a < 3; a++) for (const s of [1, -1]) {
      const [b, c] = [(a + 1) % 3, (a + 2) % 3];
      const base = verts.length;
      for (const u of at(b)) for (const v of at(c)) {
        const q = [0, 0, 0];
        [q[a], q[b], q[c]] = [s * h[a], u, v];
        const inner = q.map((x, i) => clamp(x, -h[i] + r, h[i] - r));
        const n = norm(V.sub(q, inner));
        const p = V.add(inner, V.mul(n, r));
        const way = norm(V.sub(f(n), o));
        const there = f(p);
        put(there, way, shade(V.add(there, V.mul(way, 0.2)), way), ...paint(p, n));
      }
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
        const p = base + i * 6 + j;
        const t = [p, p + 6, p + 7, p, p + 7, p + 1];
        tris.push(...(s > 0 ? t : [t[0], t[2], t[1], t[3], t[5], t[4]]));
      }
    }
  }

  /** A coin, lying on something: `f` as above, facing its z. */
  function coin(f, r, paint) {
    const o = f([0, 0, 0]);
    const n = norm(V.sub(f([0, 0, 1]), o));
    const c = put(o, n, 1, ...paint());
    const ring = Array.from({ length: 28 }, (_, i) => put(f([Math.cos((i / 28) * Math.PI * 2) * r, Math.sin((i / 28) * Math.PI * 2) * r, 0]), n, 1, ...paint()));
    ring.forEach((a, i) => tris.push(c, a, ring[(i + 1) % 28]));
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

  const count = {};
  const part = (name, fn) => {
    const v = verts.length;
    fn();
    count[name] = verts.length - v;
  };

  /** Everything made so far, as a file. From `opaque` on it is see-through,
      and from `lenses` on it is what goes under that. */
  function pack(opaque = tris.length, lenses = tris.length) {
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
    return { zip, count, corners: n, triangles: tris.length / 3, bytes: raw.length };
  }

  return { verts, tris, put, slope, sculpt, tube, dome, block, coin, lathe, part, pack };
}
