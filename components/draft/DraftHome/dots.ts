import type { Shape } from "./cases";

/**
 * The film, taken apart into dots that count things.
 *
 * Points on the GPU: twelve thousand of anything is too many to move from
 * JavaScript sixty times a second on a phone, and nothing at all for a vertex
 * shader. Every dot has where it is coming from, where it is going, and the
 * colour it had in the film; the shader does the rest.
 */

export type Box = { x: number; y: number; w: number; h: number };
type RGB = readonly [number, number, number];

export type Dots = {
  /** Lay the picture out as dots, on top of itself. */
  readonly shatter: (source: CanvasImageSource, sw: number, sh: number) => void;
  /** Regroup. Resolves nothing; ask `clock` how the race is going. */
  readonly become: (shape: Shape, at: Box) => void;
  /** Put the picture back together. */
  readonly restore: () => void;
  readonly destroy: () => void;
};

const VERT = `
attribute vec4 a_from; attribute vec4 a_to; attribute vec3 a_film;
attribute float a_seed; attribute vec2 a_mark;
uniform vec2 u_size; uniform float u_t, u_dpr, u_film, u_clock, u_bounce, u_time;
uniform vec3 u_ink, u_accent;
varying vec4 v_c;
float ease(float t){ return t < .5 ? 4.*t*t*t : 1.-pow(-2.*t+2.,3.)/2.; }
void main(){
  float t = ease(clamp(u_t*1.45 - a_seed*.45, 0., 1.));
  vec4 p = mix(a_from, a_to, t);
  float arc = sin(3.14159*t);
  float ang = a_seed*6.28318*7.;
  p.xy += vec2(cos(ang), sin(ang))*arc*(18.+60.*fract(a_seed*13.7));
  p.xy += vec2(sin(u_time*.7+ang), cos(u_time*.6+ang*1.3))*.55*(1.-u_film);
  p.y -= u_bounce*t;
  gl_Position = vec4(p.x/u_size.x*2.-1., 1.-p.y/u_size.y*2., 0., 1.);
  gl_PointSize = max(1., p.z*u_dpr);
  float lit = a_mark.x;
  if (a_mark.y >= 0.) lit = step(a_mark.y, u_clock);
  vec3 grouped = mix(u_ink, u_accent, lit);
  float dim = mix(.34, 1., lit);
  v_c = vec4(mix(grouped, a_film, u_film), p.w*mix(dim, 1., u_film));
}`;

const FRAG = `
precision mediump float; varying vec4 v_c; uniform float u_square;
void main(){
  float d = length(gl_PointCoord-.5);
  float a = mix(1.-smoothstep(.38,.5,d), 1., u_square);
  gl_FragColor = vec4(v_c.rgb*v_c.a*a, v_c.a*a);
}`;

const hex = (c: string): RGB => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) as unknown as RGB;

/** The same spread every time, so a formation is a drawing and not a dice roll. */
function noise(i: number) {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/** Fill `to` (x, y, size, alpha) and `mark` (lit, minute) for a shape. */
function arrange(shape: Shape, n: number, box: Box, to: Float32Array, mark: Float32Array) {
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const R = Math.min(box.w, box.h) / 2;
  const put = (i: number, x: number, y: number, size: number, alpha: number, lit: number, minute = -1) => {
    to.set([x, y, size, alpha], i * 4);
    mark.set([lit, minute], i * 2);
  };
  const discDot = Math.max(1.3, (R / Math.sqrt(n)) * 1.25);
  const sun = (i: number, total: number, r: number): [number, number] => {
    const d = Math.sqrt((i + 0.5) / total) * r;
    return [Math.cos(i * GOLDEN) * d, Math.sin(i * GOLDEN) * d];
  };

  switch (shape.kind) {
    case "disc":
    case "core":
    case "lost": {
      // The ones that leave are spread through the crowd, not taken off an edge.
      const step = shape.kind === "lost" ? Math.floor(n / shape.n) : 0;
      for (let i = 0; i < n; i++) {
        const [x, y] = sun(i, n, R);
        if (shape.kind === "lost" && i % step === 7 && i / step < shape.n) {
          const k = Math.floor(i / step) / shape.n;
          const a = -1.25 + k * 1.5;
          const d = R * (1.12 + 0.3 * noise(i));
          put(i, cx + Math.cos(a) * d, cy + Math.sin(a) * d, discDot * 3.2, 1, 1);
        } else if (shape.kind === "core") {
          put(i, cx + x, cy + y, discDot, 1, i < shape.n ? 1 : 0);
        } else {
          put(i, cx + x, cy + y, discDot, 1, shape.kind === "disc" ? 1 : 0);
        }
      }
      return;
    }
    case "race": {
      /* Two bars, drawn to the same scale: one minute is as wide in both. */
      const total = shape.slow + shape.fast;
      const rows = 14;
      const barH = Math.min(box.h * 0.2, 86);
      const cell = barH / rows;
      const split = Math.round((n * shape.slow) / total);
      for (let i = 0; i < n; i++) {
        const slow = i < split;
        const j = slow ? i : i - split;
        const m = slow ? split : n - split;
        const mins = slow ? shape.slow : shape.fast;
        const col = Math.floor(j / rows);
        const f = col / Math.ceil(m / rows);
        const w = (box.w * mins) / shape.slow;
        put(
          i,
          box.x + f * w,
          cy + (slow ? -barH * 1.25 : barH * 0.75) + ((j % rows) + 0.5) * cell,
          Math.max(1.4, cell * 0.56),
          1,
          0,
          f * mins,
        );
      }
      return;
    }
    case "block":
    case "cut": {
      const cols = Math.ceil(Math.sqrt((n * box.w) / (box.h * 0.6)));
      const rows = Math.ceil(n / cols);
      const cell = Math.min(box.w / cols, (box.h * 0.6) / rows);
      const gone = shape.kind === "cut" ? shape.share : 0;
      for (let i = 0; i < n; i++) {
        const c = Math.floor(i / rows);
        const x = box.x + (box.w - cols * cell) / 2 + (c + 0.5) * cell;
        const y = cy - (rows * cell) / 2 + ((i % rows) + 0.5) * cell;
        const cut = c / cols >= 1 - gone;
        put(
          i,
          cut ? x + (noise(i) - 0.5) * 60 : x,
          cut ? box.y + box.h * (1.1 + noise(i * 3) * 0.5) : y,
          cell * 0.56,
          cut ? 0 : 1,
          1,
        );
      }
      return;
    }
    case "clusters": {
      // The nearest number of columns that leaves no odd one out.
      let cols = Math.max(1, Math.round(Math.sqrt((shape.n * box.w) / box.h)));
      while (shape.n % cols) cols -= 1;
      const rows = Math.ceil(shape.n / cols);
      const cell = Math.min(box.w / cols, box.h / rows);
      const each = Math.ceil(n / shape.n);
      const r = cell * 0.36;
      const size = Math.max(1.2, (r / Math.sqrt(each)) * 1.25);
      for (let i = 0; i < n; i++) {
        const g = Math.min(shape.n - 1, Math.floor(i / each));
        const inRow = Math.min(cols, shape.n - Math.floor(g / cols) * cols);
        const [x, y] = sun(i - g * each, each, r);
        put(
          i,
          cx + ((g % cols) - (inRow - 1) / 2) * cell + x,
          cy + (Math.floor(g / cols) - (rows - 1) / 2) * cell + y,
          size,
          1,
          g < (shape.lit ?? shape.n) ? 1 : 0,
        );
      }
      return;
    }
    case "ball": {
      const r = R * 0.72;
      for (let i = 0; i < n; i++) {
        const [x, y] = sun(i, n, 1);
        // The four seams, seen a little from the side.
        const seam =
          Math.abs(x * 0.94 + y * 0.34) < 0.022 ||
          Math.abs(y * 0.94 - x * 0.34 - 0.1 * (1 - x * x)) < 0.022 ||
          Math.abs(Math.hypot(x - 1.02, y + 0.34) - 0.72) < 0.022 ||
          Math.abs(Math.hypot(x + 1.02, y - 0.34) - 0.72) < 0.022;
        put(i, cx + x * r, cy + y * r + R * 0.24, discDot * 0.8, seam ? 0.28 : 1, seam ? 0 : 1);
      }
      return;
    }
  }
}

export function makeDots(
  canvas: HTMLCanvasElement,
  n: number,
  accent: string,
  /** Minutes that have passed in the race. */
  onClock: (minutes: number) => void,
): Dots | null {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: false });
  if (!gl) return null;

  const make = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const program = gl.createProgram()!;
  gl.attachShader(program, make(gl.VERTEX_SHADER, VERT));
  gl.attachShader(program, make(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const dpr = Math.min(2, devicePixelRatio || 1);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  gl.viewport(0, 0, canvas.width, canvas.height);

  const from = new Float32Array(n * 4);
  const to = new Float32Array(n * 4);
  const film = new Float32Array(n * 3);
  const seed = new Float32Array(n).map((_, i) => noise(i));
  const mark = new Float32Array(n * 2);
  const grid = new Float32Array(n * 4);

  const attribute = (name: string, size: number, data: Float32Array) => {
    const buffer = gl.createBuffer();
    const at = gl.getAttribLocation(program, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, 0, 0);
    return () => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    };
  };
  const sendFrom = attribute("a_from", 4, from);
  const sendTo = attribute("a_to", 4, to);
  const sendFilm = attribute("a_film", 3, film);
  attribute("a_seed", 1, seed);
  const sendMark = attribute("a_mark", 2, mark);

  const u = (name: string) => gl.getUniformLocation(program, name);
  const at = {
    t: u("u_t"), film: u("u_film"), clock: u("u_clock"), bounce: u("u_bounce"),
    time: u("u_time"), square: u("u_square"),
  };
  gl.uniform2f(u("u_size"), w, h);
  gl.uniform1f(u("u_dpr"), dpr);
  gl.uniform3f(u("u_ink"), 1, 1, 1);
  gl.uniform3f(u("u_accent"), ...hex(accent));

  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DURATION = calm ? 1 : 1500;
  let began = 0;
  let filmFrom = 1;
  let filmTo = 1;
  let race = 0;
  let raceAt = 0;
  let bounce = 0;
  let frame = 0;

  const progress = () => Math.min(1, (performance.now() - began) / DURATION);

  const draw = (now: number) => {
    const t = progress();
    const f = filmFrom + (filmTo - filmFrom) * Math.min(1, t * (filmTo ? 1.05 : 1.25));
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(at.t, t);
    gl.uniform1f(at.film, f);
    gl.uniform1f(at.square, f > 0.98 ? 1 : 0);
    gl.uniform1f(at.time, calm ? 0 : now / 1000);
    gl.uniform1f(at.bounce, calm ? 0 : bounce * Math.abs(Math.sin((now - began) / 420)));
    if (race) {
      // Ten minutes a second, once the bars have formed.
      const minutes = Math.min(race, Math.max(0, now - raceAt) / 100);
      gl.uniform1f(at.clock, minutes);
      onClock(minutes);
    }
    gl.drawArrays(gl.POINTS, 0, n);
    frame = requestAnimationFrame(draw);
  };

  /** Where every dot is right now becomes where it starts from. */
  const settle = () => {
    const t = progress();
    const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
    for (let i = 0; i < n; i++) {
      const k = ease(Math.min(1, Math.max(0, t * 1.45 - seed[i] * 0.45)));
      for (let c = i * 4; c < i * 4 + 4; c++) from[c] += (to[c] - from[c]) * k;
    }
    filmFrom = filmFrom + (filmTo - filmFrom) * Math.min(1, t * (filmTo ? 1.05 : 1.25));
    sendFrom();
    began = performance.now();
  };

  return {
    shatter(source, sw, sh) {
      const cols = Math.ceil(Math.sqrt((n * w) / h));
      const rows = Math.ceil(n / cols);
      const small = document.createElement("canvas");
      small.width = cols;
      small.height = rows;
      const ctx = small.getContext("2d", { willReadFrequently: true });
      if (ctx) {
        // The same crop `object-fit: cover` is showing.
        const s = Math.max(w / sw, h / sh);
        const cw = w / s;
        const ch = h / s;
        ctx.drawImage(source, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, cols, rows);
        const px = ctx.getImageData(0, 0, cols, rows).data;
        for (let i = 0; i < n; i++) {
          for (let c = 0; c < 3; c++) film[i * 3 + c] = px[i * 4 + c] / 255;
        }
      }
      const cell = Math.max(w / cols, h / rows);
      for (let i = 0; i < n; i++) {
        grid.set([((i % cols) + 0.5) * (w / cols), (Math.floor(i / cols) + 0.5) * (h / rows), cell + 0.6, 1], i * 4);
      }
      from.set(grid);
      to.set(grid);
      sendFrom();
      sendTo();
      sendFilm();
      began = performance.now();
      frame = requestAnimationFrame(draw);
    },
    become(shape, box) {
      settle();
      filmTo = 0;
      arrange(shape, n, box, to, mark);
      race = shape.kind === "race" ? shape.slow : 0;
      raceAt = began + DURATION + 250;
      bounce = shape.kind === "ball" ? box.h * 0.34 : 0;
      gl.uniform1f(at.clock, 0);
      sendTo();
      sendMark();
    },
    restore() {
      settle();
      filmTo = 1;
      race = 0;
      bounce = 0;
      to.set(grid);
      sendTo();
    },
    destroy() {
      cancelAnimationFrame(frame);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
