import { FIGURE } from "./arrival";
import { BONES } from "./rig";

/**
 * The light, the camera and the film. A few hundred lines of WebGL instead of
 * a 3D library, because there is one thing to draw and it is him.
 *
 * The picture is laid out in the page's terms: whatever is at z = 0 is exactly
 * where a flat drawing would have it, so the point of his pen can be on a line
 * that is SVG. Things nearer to us than that are a little bigger.
 */
export type Mouth3 = {
  /** Shut to wide open, frown to grin, and how much of its width. */
  open: number;
  smile: number;
  wide: number;
};
export type Shot = {
  bones: Float32Array;
  mouth: Mouth3;
  /** Whether the pen is in the picture. */
  pen: boolean;
  /** 1 on the dark page. */
  dark: number;
  /** One unit of him in canvas pixels, and where his 0, 0 is. */
  scale: number;
  x: number;
  y: number;
  /** Where he is looked at from, in his units. */
  eye: readonly [number, number];
  /** There is a card in front of z = 0, from y = 0 down. */
  edge?: boolean;
  /** The middle of what throws a shadow. */
  middle: readonly [number, number];
  /** Above this height, in his units, he is only the points he is made of. The pen is
      a pen whatever happens. */
  bare?: number;
  /** What he has with him, if the studio was given any: a bone for each thing, laid
      out as his are. One that is nothing but zeros is not there. */
  gear?: Float32Array;
};

const FAR = 1150;

const POSE = `
uniform vec4 uBones[${BONES * 3}];
layout(location=0) in vec4 aPos;
layout(location=1) in vec4 aNor;
layout(location=2) in vec4 aCol;
layout(location=3) in uvec4 aBone;
vec3 open(vec2 b) {
  vec2 e = (b * 255.0 - 128.0) / 127.0;
  vec3 m = vec3(e, 1.0 - abs(e.x) - abs(e.y));
  float t = max(-m.z, 0.0);
  m.x += m.x >= 0.0 ? -t : t; m.y += m.y >= 0.0 ? -t : t;
  return m;
}
void place(out vec3 p, out vec3 n, out vec3 way) {
  int a = int(aBone.x) * 3; int b = int(aBone.y) * 3; float w = aCol.a;
  vec4 r0 = mix(uBones[a], uBones[b], w);
  vec4 r1 = mix(uBones[a+1], uBones[b+1], w);
  vec4 r2 = mix(uBones[a+2], uBones[b+2], w);
  vec4 q = vec4(aPos.xyz * 0.01, 1.0);
  p = vec3(dot(r0, q), dot(r1, q), dot(r2, q));
  vec3 m = open(aNor.xy);
  n = normalize(vec3(dot(r0.xyz, m), dot(r1.xyz, m), dot(r2.xyz, m)));
  m = open(aCol.xy);
  way = vec3(dot(r0.xyz, m), dot(r1.xyz, m), dot(r2.xyz, m));
}`;

const SUN = [-0.46, 0.68, 0.72].map((v, _, a) => v / Math.hypot(...a)) as [number, number, number];

const VERT = `#version 300 es
precision highp float;
${POSE}
uniform vec4 uView; uniform vec3 uEye; uniform mat4 uSun; uniform float uDot;
out vec3 vP; out vec3 vN; out vec3 vT; out vec3 vC; out vec4 vS; out float vAO; flat out int vM; flat out int vHis;
void main() {
  place(vP, vN, vT);
  float w = (${FAR}.0 - vP.z) / ${FAR}.0;
  vec2 q = vP.xy - uEye.xy + uEye.xy * w;
  gl_Position = vec4(q * uView.xy + uView.zw * w, -vP.z / 500.0 * w, w);
  gl_PointSize = uDot; vHis = aBone.x < 32u ? 1 : 0;
  vS = uSun * vec4(vP + vN * 1.6, 1.0);
  vC = aCol.rgb; vAO = aNor.z; vM = int(aNor.w * 255.0 + 0.5);
}`;

const FRAG = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 vP; in vec3 vN; in vec3 vT; in vec3 vC; in vec4 vS; in float vAO; flat in int vM; flat in int vHis;
uniform vec3 uEye; uniform vec3 uSunAt; uniform float uEdge; uniform float uDark; uniform vec3 uMouth; uniform float uBare; uniform float uDot;
uniform sampler2DShadow uShade;
out vec4 color;
vec3 lin(vec3 c) { return c * (c * (c * 0.305306 + 0.682171) + 0.012523); }
float box(vec3 r, vec3 d, float size, float soft) { return smoothstep(size - soft, size + soft, dot(r, d)); }
/* The room: a big soft window up and to the left, a strip on the right, a warm floor. */
vec3 room(vec3 r, float rough) {
  float s = mix(0.03, 0.4, rough);
  vec3 c = mix(vec3(0.20, 0.19, 0.20), vec3(0.62, 0.68, 0.78), smoothstep(-0.7, 0.9, r.y));
  c += vec3(2.6, 2.45, 2.25) * box(r, normalize(vec3(-0.6, 0.62, 0.55)), 0.86, s);
  c += vec3(1.0, 1.15, 1.4) * box(r, normalize(vec3(0.95, 0.2, 0.15)), 0.9, s);
  return c;
}
float shade() {
  vec3 s = vS.xyz * 0.5 + 0.5;
  float sum = 0.0;
  float k = 1.7 / 1024.0;
  sum += texture(uShade, vec3(s.xy + vec2(-0.9, -0.4) * k, s.z));
  sum += texture(uShade, vec3(s.xy + vec2(0.4, -0.9) * k, s.z));
  sum += texture(uShade, vec3(s.xy + vec2(0.9, 0.4) * k, s.z));
  sum += texture(uShade, vec3(s.xy + vec2(-0.4, 0.9) * k, s.z));
  return sum * 0.25;
}
void main() {
  // The top of the card he is on: below it, whatever is behind it is hidden.
  if (uEdge > 0.5 && vP.z < 0.0 && (vP.y - uEye.y) * ${FAR}.0 / (${FAR}.0 - vP.z) + uEye.y < 0.0) discard;
  if ((vP.y > uBare && vHis == 1) != (uDot > 0.0)) discard;
  vec3 n = normalize(vN);
  vec3 v = normalize(vec3(uEye.xy, ${FAR}.0) - vP);
  if (uDot > 0.0) {
    if (dot(n, v) < 0.0 || vM == 7) discard;
    float near = smoothstep(26.0, 0.0, vP.y - uBare);
    color = vec4(mix(vec3(1.0, 0.56, 0.26) * (0.34 + 0.66 * max(dot(n, uSunAt), 0.0)), vec3(1.0, 0.93, 0.84), near), 1.0);
    return;
  }
  if (!gl_FrontFacing) n = -n;
  float nv = max(dot(n, v), 0.0);
  vec3 r = reflect(-v, n);
  if (vM == 7) {
    // Glass: almost nothing, and then the window in it, and the blue it throws back.
    vec2 q = (vC.rg - 0.502) * 255.0 / 6.0;
    float at = q.x * 0.85 - q.y + r.x * 24.0;
    float band = smoothstep(1.3, 0.0, abs(at - 12.5) - 2.2) + 0.5 * smoothstep(1.0, 0.0, abs(at - 6.8) - 0.6);
    float blue = smoothstep(9.0, 0.0, length((q - vec2(-7.0 + r.x * 10.0, -6.5)) * vec2(0.8, 1.5))) + smoothstep(8.0, 0.0, length((q - vec2(9.0 + r.x * 10.0, 7.0)) * vec2(0.8, 1.4)));
    float a = 0.04 + 0.2 * band + 0.3 * pow(1.0 - nv, 3.0);
    vec3 c = vec3(0.74, 0.87, 1.0) * a + vec3(0.24, 0.36, 1.0) * blue * 0.26;
    color = vec4(c, max(a * 0.75, blue * 0.2));
    return;
  }
  if (vM == 9) {
    // Light in the air, going out as it goes on; or where it lands.
    float far = vC.r;
    float a = vC.g > 0.5 ? 0.62 * pow(1.0 - far, 1.4) : 0.4 * pow(1.0 - far, 1.3) * smoothstep(0.1, 0.95, nv);
    color = vec4(vec3(1.0, 0.86, 0.5) * a, a * mix(0.85, 0.5, uDark));
    return;
  }
  vec3 base = lin(vC);
  float alpha = 1.0;
  int m = vM;
  float ao = vAO;
  float across = (vC.b - 0.502) * 28.0;
  float strand = 0.0;
  if (m == 1) {
    strand = sin(across * 2.1) * 0.5 + sin(across * 3.9 + 1.7) * 0.3 + sin(across * 0.9 + 0.6) * 0.3;
    base = lin(vec3(0.125, 0.105, 0.115)) * (1.0 + strand * 0.35);
  }
  if (m == 8) {
    vec2 q = vec2((vC.r - 0.5) * 44.0, vC.g * 30.0 - 15.0);
    float open = uMouth.x; float w = 14.2 * uMouth.z;
    float x = clamp(q.x / w, -1.0, 1.0);
    float ax = abs(x);
    float bow = uMouth.y * (pow(ax, 2.3) * 4.7 - 0.9);
    float arch = sqrt(max(0.0, 1.0 - x * x));
    float top = bow + open * 4.4 * arch;
    float low = bow - open * 11.5 * arch;
    float side = abs(q.x) - w;
    float d = max(max(q.y - top, low - q.y), side);
    float aa = fwidth(q.y) * 0.9 + 0.05;
    // The line where they meet, thicker in the corners.
    float line = 1.0 - smoothstep(0.62 - aa, 0.62 + aa, d + smoothstep(0.86, 1.0, ax) * 0.25);
    float in_ = (1.0 - smoothstep(-aa, aa, d + 0.3)) * smoothstep(0.02, 0.12, open);
    // Lips: a dip in the middle of the top one, and the bottom one fuller.
    float taper = pow(max(0.0, 1.0 - ax * ax), 0.6);
    float up = taper * (2.5 - 0.7 * exp(-x * x * 40.0)) * mix(1.0, 0.8, open);
    float dn = pow(max(0.0, 1.0 - ax * ax * 1.25), 0.6) * 3.9 * mix(1.0, 0.85, open);
    float lips = max(smoothstep(up + 0.5, up - 0.5, q.y - top) * step(low, q.y), smoothstep(dn + 0.6, dn - 0.6, low - q.y) * step(q.y, top)) * smoothstep(0.4, -0.6, side);
    lips *= 0.78;
    float lip = max(line, lips);
    if (lip < 0.01) discard;
    vec3 c = mix(lin(vec3(0.70, 0.43, 0.36)), lin(vec3(0.27, 0.12, 0.10)), line);
    vec3 hole = lin(vec3(0.30, 0.07, 0.08));
    float tongue = smoothstep(0.8, -0.8, length((q - vec2(0.0, low + 0.5)) / vec2(w * 0.62, open * 6.5 + 0.01)) * 4.0 - 4.0);
    hole = mix(hole, lin(vec3(0.84, 0.42, 0.38)), tongue);
    float teeth = smoothstep(aa, -aa, top - 0.6 - min(3.8, open * 7.5) - q.y);
    hole = mix(hole, vec3(0.93, 0.9, 0.85), teeth);
    base = mix(c, hole, in_);
    alpha = lip; ao = 0.95; m = 0;
  }
  float nl = dot(n, uSunAt);
  float lit = shade();
  float soft = m == 0 ? 0.34 : m == 1 ? 0.2 : 0.12;
  float day = smoothstep(-soft, 1.0, nl); day *= day * 0.35 + 0.65;
  float sun = day * mix(1.0, lit, smoothstep(-0.1, 0.25, nl));
  vec3 key = vec3(1.0, 0.95, 0.88) * 1.02;
  vec3 sky = mix(vec3(0.40, 0.33, 0.30), vec3(0.58, 0.66, 0.80), n.y * 0.5 + 0.5) * mix(0.72, 0.6, uDark);
  float fill = max(dot(n, normalize(vec3(0.75, 0.1, 0.6))), 0.0) * 0.16;
  vec3 dim = mix(vec3(ao), pow(vec3(ao), vec3(0.74, 0.94, 1.0)), m == 0 ? 1.0 : 0.0);
  vec3 c = base * (key * sun + (sky + fill) * dim);
  // Light comes through skin where it turns from it.
  if (m == 0) c += base * vec3(0.42, 0.11, 0.05) * smoothstep(0.42, 0.0, abs(nl - 0.06)) * mix(0.35, 1.0, lit) * ao * 0.8;
  float rough = m == 0 ? 0.62 : m == 1 ? 0.5 : m == 2 ? 1.0 : m == 3 ? 0.55 : m == 4 ? 0.22 : m == 5 ? 0.18 : 0.05;
  float f0 = m == 5 ? 0.55 : 0.04;
  float fres = f0 + (1.0 - f0) * pow(1.0 - nv, 5.0) * (1.0 - rough * 0.8);
  vec3 h = normalize(uSunAt + v);
  float nh = max(dot(n, h), 0.0);
  float gloss = exp2(10.0 * (1.0 - rough) + 1.0);
  float spec = pow(nh, gloss) * (gloss + 8.0) / 60.0 * (m == 2 ? 0.0 : 1.0);
  if (m == 1) {
    // Combed: the shine runs across the strands and not along them.
    vec3 t = normalize(vT - n * dot(vT, n));
    float th = dot(normalize(t + n * (0.12 + strand * 0.10)), h);
    float tk = dot(normalize(t + n * (-0.16 + strand * 0.14)), h);
    float band = pow(max(1.0 - th * th, 0.0), 34.0);
    float glow = pow(max(1.0 - tk * tk, 0.0), 12.0);
    c += (vec3(0.125, 0.12, 0.132) * band + vec3(0.030, 0.025, 0.027) * glow) * mix(0.3, 1.0, sun) * smoothstep(-0.2, 0.5, nl) * ao;
  }
  if (m == 2) {
    // Cloth catches light at its edges, where the nap stands up.
    c += base * pow(1.0 - nv, 3.0) * 1.1 * ao;
    float weave = sin((vP.x + vP.y) * 5.0) * sin((vP.x - vP.y) * 5.0);
    c *= 1.0 + weave * 0.03;
  }
  c += key * spec * 0.16 * sun * (m == 0 ? 0.55 : m == 1 ? 0.0 : 1.0) * (m == 6 ? 3.0 : 1.0);
  c += room(r, rough) * fres * mix(ao, 1.0, 0.3) * (m == 2 ? 0.1 : m == 1 ? 0.06 : 1.0) * (m == 5 ? base * 1.6 + 0.1 : vec3(1.0));
  // A light behind him, both sides, so he comes off the page.
  float edge = pow(1.0 - nv, 2.6) * smoothstep(-0.1, 0.6, n.y * 0.5 + abs(n.x) * 0.8);
  c += mix(vec3(0.5, 0.53, 0.6) * 0.32, vec3(0.95, 0.9, 0.86) * 0.85, uDark) * edge * ao * (base * 0.6 + 0.24);
  if (m == 6) c = mix(c, base * 1.0, 0.45);
  
  // Straight, until it is nearly white.
  c = mix(c, 0.55 + 0.45 * tanh((c - 0.55) / 0.45), step(0.55, c));
  c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
  color = vec4(c * alpha, alpha);
}`;

const SHADE_VERT = `#version 300 es
precision highp float;
${POSE}
uniform mat4 uSun;
void main() { vec3 p; vec3 n; vec3 t; place(p, n, t); gl_Position = uSun * vec4(p, 1.0); }`;
const SHADE_FRAG = `#version 300 es
precision mediump float;
void main() {}`;

type Mesh = { vertices: ArrayBuffer; index: Uint16Array<ArrayBuffer>; body: number; solid: number; glass: number };

/** Undoes what build.mjs did to make it small. */
function unpack(raw: ArrayBuffer): Mesh {
  const [n, count, solid, glass] = new Uint32Array(raw, 0, 4);
  const b = new Uint8Array(raw, 16);
  const vertices = new ArrayBuffer(n * 20);
  const s16 = new Int16Array(vertices);
  const u8 = new Uint8Array(vertices);
  for (let a = 0; a < 3; a++) {
    let at = 0;
    for (let i = 0; i < n; i++) {
      const z = b[a * n + i] | (b[(a + 3) * n + i] << 8);
      at += (z >>> 1) ^ -(z & 1);
      s16[i * 10 + a] = at;
    }
  }
  const plane = (k: number) => (6 + k) * n;
  // nx ny ao mat, r g b weight, bone bone
  [0, 1, 2, 6, 3, 4, 5, 9, 7, 8].forEach((k, to) => {
    const from = plane(k);
    for (let i = 0; i < n; i++) u8[i * 20 + 8 + to] = b[from + i];
  });
  const index = new Uint16Array(count);
  const at = 16 * n;
  let newest = 0;
  let body = 0;
  for (let i = 0; i < count; i++) {
    const back = b[at + i] | (b[at + count + i] << 8);
    index[i] = back ? newest - back : newest++;
    // The pen is the last solid thing, so everything before it can go alone.
    if (i < solid && u8[index[i] * 20 + 16] < 32) body = i + 1;
  }
  return { vertices, index, body, solid, glass };
}

const open = (file: Promise<Response>) =>
  file
    .then((r) => {
      if (!r.ok || !r.body) throw new Error(`figure: ${r.status}`);
      return new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    })
    .then(unpack);

let mesh: Promise<Mesh> | undefined;
/** Him, once. Asked for by whichever scene needs him first. */
export function sculpture() {
  // The page's own script may have asked already, if there is an opening to do.
  const early = (window as { __him?: Promise<Response> }).__him;
  mesh ??= open(early ?? fetch(FIGURE));
  mesh.catch(() => {
    mesh = undefined;
    delete (window as { __him?: unknown }).__him;
  });
  return mesh;
}

/** Somewhere to draw him, inside `host`, or null if it cannot be done here. `gear` is
    a file of things for him to have: see scripts/figure/gear.mjs. */
export async function studio(host: Element, gear?: string): Promise<Studio | null> {
  try {
    const [m, more] = await Promise.all([sculpture(), gear ? open(fetch(gear)) : undefined]);
    const canvas = document.createElement("canvas");
    const s = new Studio(canvas, m, more);
    host.append(canvas);
    return s;
  } catch {
    return null;
  }
}

const SHADOW = 1024;

export class Studio {
  private readonly gl: WebGL2RenderingContext;
  private readonly look: WebGLProgram;
  private readonly cast: WebGLProgram;
  private readonly at: Record<string, WebGLUniformLocation | null> = {};
  private readonly depth: WebGLTexture;
  private readonly frame: WebGLFramebuffer;
  private readonly things: WebGLVertexArrayObject | null = null;
  lost = false;

  /** Throws if this browser cannot, and then he stays a drawing. */
  constructor(readonly canvas: HTMLCanvasElement, private readonly mesh: Mesh, private readonly gear?: Mesh) {
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" });
    if (!gl) throw new Error("no webgl2");
    this.gl = gl;
    const make = (v: string, f: string) => {
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) {
        const s = gl.createShader(type)!;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        gl.attachShader(p, s);
        gl.deleteShader(s);
      }
      gl.linkProgram(p);
      return p;
    };
    this.look = make(VERT, FRAG);
    this.cast = make(SHADE_VERT, SHADE_FRAG);
    for (const p of [this.look, this.cast]) {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(p) || gl.getAttachedShaders(p)?.map((s) => gl.getShaderInfoLog(s)).join() || "shader");
      }
    }
    for (const u of ["uView", "uEye", "uSun", "uSunAt", "uDark", "uMouth", "uShade", "uEdge", "uBones", "uBare", "uDot"]) this.at[u] = gl.getUniformLocation(this.look, u);
    this.at.castSun = gl.getUniformLocation(this.cast, "uSun");
    this.at.castBones = gl.getUniformLocation(this.cast, "uBones");

    const load = (m: Mesh) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, m.vertices, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.index, gl.STATIC_DRAW);
      for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(0, 4, gl.SHORT, false, 20, 0);
      gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 20, 8);
      gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 20, 12);
      gl.vertexAttribIPointer(3, 4, gl.UNSIGNED_BYTE, 20, 16);
    };
    if (gear) {
      this.things = gl.createVertexArray();
      gl.bindVertexArray(this.things);
      load(gear);
      gl.bindVertexArray(null);
    }
    load(mesh);

    this.depth = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.depth);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW, SHADOW);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    // Whatever is too far out to be in the picture has nothing over it.
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    this.frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.depth, 0);
    gl.drawBuffers([gl.NONE]);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    canvas.addEventListener("webglcontextlost", () => {
      this.lost = true;
    });
  }

  /** How many real pixels it is, if that has changed. Doing it wipes it. */
  size(w: number, h: number) {
    const { canvas } = this;
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
  }

  draw(s: Shot) {
    const { gl, at, canvas, mesh } = this;
    const solid = s.pen ? mesh.solid : mesh.body;
    /** The same again, for what he has with him. */
    const things = (bones: WebGLUniformLocation | null, from: number, to: number) => {
      if (!this.gear || !s.gear) return;
      gl.bindVertexArray(this.things);
      gl.uniform4fv(bones, s.gear);
      gl.drawElements(gl.TRIANGLES, to - from, gl.UNSIGNED_SHORT, from * 2);
      gl.bindVertexArray(null);
      gl.uniform4fv(bones, s.bones);
    };

    // ---- what the sun can see
    const [x, y, z] = SUN;
    const h = Math.hypot(x, z);
    const right = [z / h, 0, -x / h];
    const up = [-(x * y) / h, h, -(z * y) / h];
    const R = 1 / 185;
    const c = [...s.middle, 0];
    const row = (v: number[], k: number) => [v[0] * k, v[1] * k, v[2] * k, -(v[0] * c[0] + v[1] * c[1] + v[2] * c[2]) * k];
    const r = [row(right, R), row(up, R), row([-x, -y, -z], 1 / 330), [0, 0, 0, 1]];
    const sun = new Float32Array(16);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) sun[j * 4 + i] = r[i][j];
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame);
    gl.viewport(0, 0, SHADOW, SHADOW);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.cast);
    gl.uniformMatrix4fv(at.castSun, false, sun);
    gl.uniform4fv(at.castBones, s.bones);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(2.5, 4);
    gl.disable(gl.BLEND);
    gl.drawElements(gl.TRIANGLES, solid, gl.UNSIGNED_SHORT, 0);
    things(at.castBones, 0, this.gear?.solid ?? 0);
    gl.disable(gl.POLYGON_OFFSET_FILL);

    // ---- and what we can
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.look);
    gl.uniform4f(at.uView, (2 * s.scale) / canvas.width, (2 * s.scale) / canvas.height, (2 * s.x) / canvas.width - 1, 1 - (2 * s.y) / canvas.height);
    gl.uniform3f(at.uEye, s.eye[0], s.eye[1], 0);
    gl.uniformMatrix4fv(at.uSun, false, sun);
    gl.uniform3f(at.uSunAt, x, y, z);
    gl.uniform1f(at.uDark, s.dark);
    gl.uniform3f(at.uMouth, s.mouth.open, s.mouth.smile, s.mouth.wide);
    gl.uniform1f(at.uEdge, s.edge ? 1 : 0);
    gl.uniform1i(at.uShade, 0);
    gl.uniform4fv(at.uBones, s.bones);
    gl.uniform1f(at.uBare, s.bare ?? 1e6);
    gl.uniform1f(at.uDot, 0);
    gl.drawElements(gl.TRIANGLES, solid, gl.UNSIGNED_SHORT, 0);
    things(at.uBones, 0, this.gear?.solid ?? 0);
    if (s.bare !== undefined) {
      gl.uniform1f(at.uDot, Math.max(1, s.scale * 0.62));
      gl.drawArrays(gl.POINTS, 0, mesh.vertices.byteLength / 20);
      gl.uniform1f(at.uDot, 0);
    }
    // The mouth is on his face, and the glass is in front of it.
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.drawElements(gl.TRIANGLES, mesh.index.length - mesh.glass, gl.UNSIGNED_SHORT, mesh.glass * 2);
    gl.drawElements(gl.TRIANGLES, mesh.glass - mesh.solid, gl.UNSIGNED_SHORT, mesh.solid * 2);
    things(at.uBones, this.gear?.solid ?? 0, this.gear?.glass ?? 0);
    gl.depthMask(true);
  }

  end() {
    this.canvas.remove();
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
