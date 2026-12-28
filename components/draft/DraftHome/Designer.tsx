import type { ReactNode } from "react";
import { COLLAR, figure, REST, type Pose } from "./pose";
import styles from "./Designer.module.css";

const F = figure(REST);
type Moves = keyof typeof F.transform;
type Shows = keyof typeof F.show;
type Lines = keyof typeof F.d;

/** What he is wrapped in. Goes on the <svg>, or anything around it. */
export const inks = styles.inks;

/**
 * The designer. Rendered in the resting pose, so he is already standing there
 * in the first frame; `puppet` moves him after.
 *
 * Drawn twice. The first time in one flat colour and a little fatter, which is
 * the only outline he has: it goes round all of him and never between one part
 * and the next, so he is a person and not a set of pieces.
 */
export default function Designer() {
  return (
    <g>
      <g className={styles.rim}><Parts /></g>
      <Parts />
    </g>
  );
}

function Parts() {
  return (
    <>
      {/* Behind him, or the far end of it shows through his chest. */}
      <Moving by="pen" show="pen"><Pen /></Moving>
      <Leg n={2} />
      <Leg n={1} />
      <Moving by="body">
        <g transform={`translate(${COLLAR[0]} ${COLLAR[1]})`}><Shirt /></g>
        <Moving by="head"><Face /></Moving>
      </Moving>
      <Moving by="pole" show="pole"><g transform="translate(112 0)"><Pen length={224} /></g></Moving>
      <Arm n={2} />
      <Moving by="open2" show="open2"><OpenHand /></Moving>
      <Moving by="easy2" show="easy2"><EasyHand /></Moving>
      <Moving by="fist2" show="pole"><Fist /></Moving>
      <Sleeve n={2} />
      <Arm n={1} />
      <Moving by="open1" show="open1"><OpenHand /></Moving>
      <Moving by="grip" show="grip"><Grip /></Moving>
      <Moving by="fist1" show="pole"><Fist /></Moving>
      <Sleeve n={1} />
    </>
  );
}

function Moving({ by, show, children }: { by: Moves; show?: Shows; children: ReactNode }) {
  return (
    <g data-t={by} data-v={show} transform={F.transform[by]} display={show && !F.show[show] ? "none" : undefined}>
      {children}
    </g>
  );
}

function Mouth({ is, children }: { is: Shows; children: ReactNode }) {
  return <g data-v={is} display={F.show[is] ? undefined : "none"}>{children}</g>;
}

const Line = ({ name, className }: { name: Lines; className: string }) => (
  <path data-p={name} d={F.d[name]} className={className} />
);

function Leg({ n }: { n: 1 | 2 }) {
  return (
    <>
      <Line name={`leg${n}`} className={styles.denimLow} />
      <g transform="translate(-1.800 0)"><Line name={`leg${n}`} className={styles.denim} /></g>
      <Moving by={`shoe${n}`}><Shoe /></Moving>
    </>
  );
}

function Arm({ n }: { n: 1 | 2 }) {
  return (
    <>
      <Line name={`fore${n}`} className={styles.armLow} />
      <g transform="translate(-1.200 -.8)"><Line name={`fore${n}`} className={styles.arm} /></g>
    </>
  );
}

function Sleeve({ n }: { n: 1 | 2 }) {
  return (
    <>
      <Line name={`sleeve${n}`} className={styles.sleeveLow} />
      <g transform="translate(-1 -1)"><Line name={`sleeve${n}`} className={styles.sleeve} /></g>
      <Moving by={`cuff${n}`}>
        <rect className={styles.cuff} x={3} y={-12} width={9.500} height={24} rx={3.200} />
      </Moving>
    </>
  );
}

/** 0, 0 is between his shoulders; the hem is at 82. */
function Shirt() {
  return (
    <>
      <path className={styles.denimFill} d="M-23 60H23V82C23 90 4 92 0 88 -4 92 -23 90 -23 82Z" />
      <path className={styles.neck} d="M-10 -14H10V6C6 13 -6 13 -10 6Z" />
      <path
        className={styles.cloth}
        d="M-12 -1C-20 2 -30 3 -34 11 -35 30 -31 54 -31 77 -31 81 -28 82 -24 82.500 -10 85 10 85 24 82.500 28 82 31 81 31 77 31 54 35 30 34 11 30 3 20 2 12 -1L1 16Z"
      />
      {/* The side away from the light, and two places the cloth pulls. */}
      <path className={styles.clothLow} d="M34 11C35 30 31 54 31 77 31 81 28 82 24 82.500 18 83.500 12 84 6 84.300 17 78 22 62 22 42 22 30 24 18 27 6 30 7 33 8 34 11Z" />
      <path className={styles.fold} d="M-26 40C-22 45 -17 47 -11 47M-27 70C-22 67 -17 66 -12 67" />
      <path className={styles.seam} d="M1 17V84" />
      <path className={styles.button} d="M-3.500 27V27M-3.500 42V42M-3.500 57V57M-3.500 72V72" />
      <path className={styles.pocket} d="M9 27H21V37C21 39 16 41 15 41 14 41 9 39 9 37Z" />
      {/* Open at the neck. */}
      <path className={styles.skinLow} d="M-9 1 1 17 10 1C5 6 -4 6 -9 1Z" />
      <path className={styles.collar} d="M-11 -6C-15 -3 -17 2 -16 8L-9 15 1 17C-5 11 -9 4 -11 -6Z" />
      <path className={styles.collar} d="M11 -6C15 -3 17 2 16 8L10 15 1 17C6 11 9 4 11 -6Z" />
    </>
  );
}

const LENS = "M-13 -8.500C-12.500 -11 -11 -11.700 -8 -11.800 -3 -12 4 -12 8.500 -11.600 12 -11.300 13.500 -10 13.400 -6.500 13.200 -1 12.500 4 9.500 7.500 7 10.300 3 10.800 -1 10.700 -6 10.500 -9.500 9 -11.300 5 -13 1 -13.700 -4 -13 -8.500Z";

/** 0, 0 is where his chin meets his collar. */
function Face() {
  return (
    <g transform="translate(0 -5)">
      <Moving by="ears">
        <path className={styles.skin} d="M-37 -56C-47 -60 -49 -48 -45 -40 -43 -35 -38 -33 -35 -37ZM37 -56C47 -60 49 -48 45 -40 43 -35 38 -33 35 -37Z" />
        <path className={styles.crease} d="M-43 -51C-40 -50 -39 -45 -41 -41M43 -51C40 -50 39 -45 41 -41" />
      </Moving>
      <path className={styles.skin} d="M-40 -66C-41 -44 -40 -29 -33 -16 -26 -4 -12 1 0 1 12 1 26 -4 33 -16 40 -29 41 -44 40 -66 39 -96 -39 -96 -40 -66Z" />
      {/* One soft side, so that he is round. */}
      <path className={styles.skinLow} d="M40 -66C41 -44 40 -29 33 -16 26 -4 12 1 0 1 -4 1 -9 .4 -13 -.9 9 -1 25 -11 31 -28 34 -40 35 -54 34 -70Z" />
      <Moving by="features">
        <path className={styles.blush} d="M-25 -30H-25.100M25 -30H25.100" />
        {/* A day without shaving. */}
<path className={styles.stubble} d="M-17 -27C-12 -33 -5 -32 0 -31 5 -32 12 -33 17 -27 21 -24 26 -25 30 -27 28 -16 20 -5 0 -4 -20 -5 -28 -16 -30 -27 -26 -25 -21 -24 -17 -27Z" />
        <path className={styles.nose} d="M-4.500 -36.500C-6 -33 -2.500 -31 0 -32.500 2.500 -31 6 -33 4.500 -36.500" />
        <Mouth is="smile">
          <path className={styles.lip} d="M-12.500 -24.500C-6 -16.500 7 -16.500 13 -25.500" />
          <path className={styles.nose} d="M-4 -12.500C-1.500 -11.500 2 -11.500 4 -12.500" />
        </Mouth>
        <Mouth is="work">
          <path className={styles.tongue} d="M4 -21.500C5 -14 12.500 -14.500 11.500 -22.500Z" />
          <path className={styles.lip} d="M-9 -20.500C-3 -22.500 5 -22 12 -23" />
        </Mouth>
        <Mouth is="oh">
          <path className={styles.lip} d="M-11 -20C-8 -24.500 -5 -17 -1.500 -20.500 2 -24 5 -17 10.500 -21.500" />
        </Mouth>
        <Mouth is="scream">
          <path className={styles.mouth} d="M-14 -25C-8 -29.500 8 -29.500 14 -25 17 -15 11 -3.500 0 -3.500 -11 -3.500 -17 -15 -14 -25Z" />
          <path className={styles.tooth} d="M-12.500 -25.200C-7 -28 7 -28 12.500 -25.200 12 -21.500 10 -20.500 0 -20.500 -10 -20.500 -12 -21.500 -12.500 -25.200Z" />
          <path className={styles.tongue} d="M-9.500 -8.500C-6 -14.500 6 -14.500 9.500 -8.500 5 -4 -5 -4 -9.500 -8.500Z" />
        </Mouth>
        <Eye n={1} />
        <Eye n={2} />
      </Moving>
      <Moving by="hair"><Hair /></Moving>
      <Moving by="features">
        <Moving by="brows">
          <path className={styles.brow} d="M-26 -65.500C-22 -68.500 -16 -68.500 -11 -66M11 -66C16 -68.500 22 -68.500 26 -65.500" />
        </Moving>
        <Moving by="glasses">
          <g transform="translate(-17.500 -47.500)"><path d={LENS} className={styles.lens} /><path className={styles.glint} d="M-9.800 -3.500 -5.500 -9M-9.800 1.800 -1.500 -9" /></g>
          <g transform="translate(17.500 -47.500) scale(-1 1)"><path d={LENS} className={styles.lens} /></g>
          <path className={styles.glint} d="M21.500 -39.500 28 -47.500M26 -39.500 28 -42" />
          <path className={styles.frame} d="M-4.300 -53C-2 -55.500 2 -55.500 4.300 -53M-30.500 -55.500 -37 -57.500M30.500 -55.500 37 -57.500" />
        </Moving>
      </Moving>
    </g>
  );
}

/** A great deal of it, down to his eyebrows, pushed over to one side. */
function Hair() {
  return (
    <>
      <path
        className={styles.hair}
        d="M-40 -45C-46 -52 -51 -66 -50 -79 -52 -81 -53 -84 -53 -86 -51 -86 -50 -86 -48 -87 -45 -99 -36 -108 -25 -113 -26 -116 -26 -118 -25 -120 -21 -118 -17 -117 -14 -117 -4 -120 10 -120 20 -116 24 -117 28 -118 32 -117 31 -115 30 -113 30 -111 41 -105 49 -95 50 -83 52 -82 54 -80 55 -78 53 -77 51 -76 50 -75 50 -63 46 -52 40 -45 37 -50 37 -58 36 -66 33 -69 31 -73 30 -77 28 -73 24 -70 19 -68.500 21 -72 21 -75 20 -79 15 -73 8 -69 -1 -68 2 -71 3 -75 3 -79 -4 -73 -12 -69.500 -21 -69 -18 -72 -17 -75 -17 -78 -23 -75 -30 -71 -35 -65 -37 -58 -37 -50 -40 -45Z"
      />
      <path
        className={styles.hairLit}
        d="M-40 -84C-37 -97 -27 -106 -13 -109 -24 -102 -31 -94 -34 -82 -36 -84 -38 -84 -40 -84ZM-24 -86C-20 -97 -9 -105 6 -107 -4 -101 -12 -94 -16 -84 -19 -86 -21 -86 -24 -86ZM6 -88C10 -96 17 -102 27 -103 20 -98 15 -93 13 -86 10 -88 8 -88 6 -88Z"
      />
    </>
  );
}

function Eye({ n }: { n: 1 | 2 }) {
  return (
    <Moving by={`eye${n}`}>
      <ellipse className={styles.white} rx={8} ry={7.400} />
      <Moving by={`iris${n}`}>
        <ellipse className={styles.iris} rx={4.700} ry={5.200} />
        <circle className={styles.white} r={1.500} cx={-1.600} cy={-2} />
      </Moving>
      <path className={styles.lid} d="M-8.400 -1.500C-7 -9 7 -9 8.400 -1.500" />
    </Moving>
  );
}

function Shoe() {
  return (
    <>
      <path className={styles.shoe} d="M-10 -5C-10 -9 9 -9 10 -4 12 0 24 -1 26 6 26.500 9 26 12 23 12H-8C-11 12 -11 9 -11 5 -11 1 -10 -1 -10 -5Z" />
      <path className={styles.sole} d="M-11 7.500H26.200C26.300 10 25.500 12 23 12H-8C-11 12 -11 10 -11 7.500Z" />
      <path className={styles.tab} d="M-10.500 -4C-8 -4 -7 0 -7.500 7.500H-11C-11.300 3 -10.700 0 -10.500 -4Z" />
      <path className={styles.lace} d="M10 -2.500 6 1M14 -.5 10 3" />
    </>
  );
}

/* Hands: the wrist is at 0, 0 and the fingers run along x. */
function Digits({ d, w }: { d: string[]; w: number[] }) {
  return d.map((p, i) => <path key={i} d={p} className={styles.digit} style={{ ["--w" as string]: w[i] }} />);
}

function OpenHand() {
  return (
    <>
      <Digits
        d={["M0 0C4 0 7 0 9 0", "M11 -4.500C16 -8 19 -10 23 -13", "M13 -1.500C19 -3 23 -4 28 -5", "M13 2C19 3 23 3.500 27.500 4.500", "M10 5C14 7.500 17 9.500 20 12", "M5 -4C6 -9 7 -12 9 -16"]}
        w={[14, 6, 6.2, 6, 5.4, 6]}
      />
      <path className={styles.crease} d="M7 4.500C10 4 12.500 1.500 12.500 -1.500" />
    </>
  );
}

/** Doing nothing, by his side. */
function EasyHand() {
  return (
    <>
      <Digits d={["M0 0C4 0 6 0 8 .5", "M9 -3.500C14 -4 17 -3 20 -1", "M10 .5C15 .5 18 1.500 20.500 3", "M9 4C13 4.500 16 5.500 18 7", "M4 -5C8 -8.500 12 -9.500 15 -8.500"]} w={[14, 5.8, 5.8, 5.4, 5.6]} />
      <path className={styles.crease} d="M12.500 -1.500 17 -.8M12.500 2.500 17 3.800" />
    </>
  );
}

/** Around the pen: thumb on this side of it, a finger along the top. */
function Grip() {
  return (
    <>
      <Digits
        d={["M0 0C4 0 8 .5 11 1", "M10 -5C17 -8.500 24 -7.500 31 -3", "M9 7C15 10 21 9 27 5", "M7 10C12 13.500 17 13.500 21 10.500"]}
        w={[14.5, 6.2, 6.4, 5.8]}
      />
      <path className={styles.crease} d="M11 2.500C17 5 23 4.500 28 1.500M11 10.500C15 11.300 19 10.500 22 8" />
    </>
  );
}

/** Knuckles over the pen, held level. The barrel runs along x. */
function Fist() {
  return (
    <>
      <Digits d={["M-4 -1C-1 -2 3 -2 6 -1", "M-7 -4V6", "M-2 -5V7", "M3.200 -5V7", "M8 -4V6"]} w={[13, 5.8, 6, 6, 5.6]} />
      <path className={styles.crease} d="M-4.500 -1V7M.6 -1.500V8M5.700 -1V7" />
    </>
  );
}

/** What is left of him: four fingers over an edge at y = 0. */
export function Fingers({ flip }: { flip?: boolean }) {
  const to = [8, 11, 11.500, 9.500];
  const x = [-12, -4, 4, 12];
  return (
    <g transform={flip ? "scale(-1 1)" : undefined}>
      {x.map((at, i) => <path key={at} className={styles.fingerEdge} d={`M${at} -5V${to[i]}`} />)}
      {x.map((at, i) => (
        <g key={at}>
          <path className={styles.finger} d={`M${at} -5V${to[i]}`} />
          <path className={styles.nail} d={`M${at} ${to[i] - 1}V${to[i] + 0.5}`} />
        </g>
      ))}
      <path className={styles.crease} d="M-8 -5V7M0 -5V9M8 -5V8" />
    </g>
  );
}

/** The pen tool, held like a pen. Its point is at 0, 0 and it faces right. */
function Pen({ length = 126 }: { length?: number }) {
  const end = -length;
  return (
    <>
      <path className={styles.barrel} d={`M${end} -6L-52 -8V8L${end} 6C${end - 4} 4 ${end - 4} -4 ${end} -6Z`} />
      <path className={styles.barrelLow} d={`M${end - 2.5} 1.800L-52 2.500V8L${end} 6C${end - 1.5} 5.500 ${end - 2.5} 4 ${end - 2.5} 1.800Z`} />
      <path className={styles.ferrule} d="M-57 -9.500H-47V9.500H-57Z" />
      <path className={styles.nib} d="M0 0C-13 -6 -20 -12 -28 -16L-47 -9.500V9.500L-28 16C-20 12 -13 6 0 0Z" />
      <path className={styles.slit} d="M-3 0H-24" />
      <circle className={styles.hole} cx={-27} cy={0} r={3.2} />
    </>
  );
}

/** The pen on its own, with the same line around it that he has. */
export function LoosePen({ length }: { length?: number }) {
  return (
    <>
      <g className={styles.rim}><Pen length={length} /></g>
      <Pen length={length} />
    </>
  );
}

/** Finds the pieces once, and hands back what puts them in a pose. */
export function puppet(root: SVGElement) {
  const all = (attr: string, key: string) => [...root.querySelectorAll(`[${attr}="${key}"]`)];
  const paths = Object.keys(F.d).map((k) => [k as Lines, all("data-p", k)] as const);
  const moves = Object.keys(F.transform).map((k) => [k as Moves, all("data-t", k)] as const);
  const shows = Object.keys(F.show).map((k) => [k as Shows, all("data-v", k)] as const);
  // Most of him is not moving most of the time.
  const last: Record<string, string | boolean> = {};
  const changed = (k: string, v: string | boolean) => last[k] !== v && ((last[k] = v), true);
  return (pose: Pose) => {
    const f = figure(pose);
    for (const [k, els] of paths) if (changed(k, f.d[k])) for (const el of els) el.setAttribute("d", f.d[k]);
    for (const [k, els] of moves) {
      if (changed(`t${k}`, f.transform[k])) for (const el of els) el.setAttribute("transform", f.transform[k]);
    }
    for (const [k, els] of shows) {
      if (!changed(`v${k}`, f.show[k])) continue;
      for (const el of els) {
        if (f.show[k]) el.removeAttribute("display");
        else el.setAttribute("display", "none");
      }
    }
  };
}
