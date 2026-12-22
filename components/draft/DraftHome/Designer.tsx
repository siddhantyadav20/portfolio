import { HEAD, HINGE, JAW, MOUTH, NAPE } from "./face";
import { figure, REST, type Pose } from "./pose";
import styles from "./Loader.module.css";


/**
 * The designer: his own face on a drawn body. Rendered in the resting pose, so
 * he is already standing there in the first frame; `strike` moves him after.
 */
export default function Designer() {
  const f = figure(REST);
  return (
    <g>
      {/* Far arm, legs, body, head, near arm, pen: back to front. */}
      <g data-d="far">
        <Limb name="sleeve2" d={f.sleeve2} w={21} tone="cloth" />
        <Limb name="fore2" d={f.fore2} w={12} tone="skin" />
        <circle data-d="hand2" transform={f.hand2} r={8} className={styles.skinEdge} />
      </g>
      <Limb name="legB" d={f.legB} w={25} tone="denim" />
      <Shoe name="footB" at={f.footB} />
      <Limb name="legA" d={f.legA} w={25} tone="denim" />
      <Shoe name="footA" at={f.footA} />

      <g data-d="body" transform={f.body}>
        <path className={styles.skinEdge} d="M-5 -205 20 -205 22 -180 -6 -180Z" />
        <path
          className={styles.shirt}
          d="M-14 -190C-8 -194 0 -195 8 -194 18 -194 26 -190 29 -182 33 -166 31 -140 28 -102 14 -96 -10 -96 -25 -102 -28 -130 -30 -156 -26 -176 -24 -184 -20 -188 -14 -190Z"
        />
        <path className={styles.seam} d="M20 -188C22 -160 21 -130 18 -100" />
        <path className={styles.collar} d="M-9 -194C-2 -186 12 -184 24 -189L22 -196 -7 -199Z" />
        <g data-d="head" transform={f.head}>
          <g transform={`translate(${-NAPE[0]} ${-NAPE[1]})`}>
            <path d={MOUTH} className={styles.mouth} />
            <g data-d="jaw" transform={`rotate(${f.jaw} ${HINGE[0]} ${HINGE[1]})`}>
              <Tones of={JAW} />
            </g>
            <Tones of={HEAD} />
          </g>
        </g>
      </g>

      <g data-d="pen" transform={f.pen ?? undefined}>
        <Pen />
      </g>
      <Limb name="fore" d={f.fore} w={13} tone="skin" />
      <Limb name="sleeve" d={f.sleeve} w={22} tone="cloth" />
      <circle data-d="hand" transform={f.hand} r={9.5} className={styles.skinEdge} />
    </g>
  );
}

function Tones({ of }: { of: { sil: string; mid: string; dark: string } }) {
  return (
    <>
      <path d={of.sil} className={styles.face} />
      <path d={of.mid} className={styles.shade} />
      <path d={of.dark} className={styles.hair} />
    </>
  );
}

/** A line drawn twice, so it has an edge. */
function Limb({ name, d, w, tone }: { name: string; d: string; w: number; tone: "cloth" | "skin" | "denim" }) {
  return (
    <>
      <path data-d={name} d={d} className={styles.edge} strokeWidth={w + 3.4} />
      <path data-d={name} d={d} className={styles[tone]} strokeWidth={w} />
    </>
  );
}

function Shoe({ name, at }: { name: string; at: string }) {
  return (
    <path
      data-d={name}
      transform={at}
      className={styles.shoe}
      d="M-14.5 -7 14.5 -7C18 0 32 -1 33 9L32 14 -14.5 14C-17 8 -16 0 -14.5 -7Z"
    />
  );
}

/** The pen tool, held like a pen. Its point is at 0, 0 and it faces right. */
function Pen() {
  return (
    <>
      <path className={styles.barrel} d="M-142 -6.5 -50 -9 -50 9 -142 6.5C-146 4 -146 -4 -142 -6.5Z" />
      <path className={styles.nib} d="M0 0C-14 -7 -22 -14 -30 -18L-50 -11 -50 11 -30 18C-22 14 -14 7 0 0Z" />
      <path className={styles.slit} d="M-3 0H-25" />
      <circle className={styles.hole} cx={-28} cy={0} r={3.6} />
    </>
  );
}

/** Moves the drawing under `root` into a pose. */
export function strike(root: SVGElement, pose: Pose) {
  const f = figure(pose);
  const set = (name: string, attr: string, value: string) => {
    for (const el of root.querySelectorAll(`[data-d="${name}"]`)) el.setAttribute(attr, value);
  };
  for (const name of ["legA", "legB", "sleeve", "fore", "sleeve2", "fore2"] as const) set(name, "d", f[name]);
  for (const name of ["footA", "footB", "body", "head", "hand", "hand2"] as const) set(name, "transform", f[name]);
  set("jaw", "transform", `rotate(${f.jaw} ${HINGE[0]} ${HINGE[1]})`);
  if (f.pen) set("pen", "transform", f.pen);
}
