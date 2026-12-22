import type { ReactNode } from "react";
import { HAIR, HEAD, NECK, SLEEVE, SLEEVE_2, TORSO } from "./art";
import { COLLAR, figure, REST, type Pose } from "./pose";
import styles from "./Loader.module.css";

const F = figure(REST);
type Moves = keyof typeof F.transform;
type Shows = keyof typeof F.show;

/**
 * The designer. Rendered in the resting pose, so he is already standing there
 * in the first frame; `puppet` moves him after.
 *
 * His face looks one way or another by sliding the features over the head they
 * sit on, glasses a little further than eyes: cut paper, not three dimensions.
 */
export default function Designer() {
  return (
    <g>
      <Taper name="leg2" tone="denim" />
      <Moving by="shoe2"><Shoe /></Moving>
      <Taper name="leg1" tone="denim" />
      <Moving by="shoe1"><Shoe /></Moving>

      <Taper name="fore2" tone="skin" />
      <Moving by="open2" show="open2"><OpenHand /></Moving>
      <Moving by="sleeve2"><Sleeve d={SLEEVE_2} /></Moving>

      <Moving by="body">
        <g transform={`translate(${COLLAR[0]} ${COLLAR[1]})`}>
          <Shirt />
          <path d={NECK} className={styles.shade} />
          <path className={styles.collar} d="M-15 1C-17 6 -16 12 -13 17L-2 21C-7 14 -11 8 -12 0Z" />
          <path className={styles.collar} d="M14 0C16 5 16 11 13 17L1 22C6 14 10 8 11 -1Z" />
        </g>
        <Moving by="head"><Face /></Moving>
      </Moving>

      <Moving by="pen" show="grip"><Pen /></Moving>
      <Taper name="fore1" tone="skin" />
      <Moving by="open1" show="open1"><OpenHand /></Moving>
      <Moving by="grip" show="grip"><Grip /></Moving>
      <Moving by="sleeve1"><Sleeve d={SLEEVE} /></Moving>
    </g>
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

/** Something with an edge, and the side of it that is in shadow. */
function Taper({ name, tone }: { name: "leg1" | "leg2" | "fore1" | "fore2"; tone: "denim" | "skin" }) {
  return (
    <>
      <path data-p={name} d={F.d[name]} className={styles[tone]} />
      <path data-p={`${name}s`} d={F.d[`${name}s`]} className={styles[`${tone}Shade`]} />
    </>
  );
}

/** His outline, with the folds drawn into it: where the light falls, then
    where the cloth pulls. */
function Shirt() {
  return (
    <>
      <path d={TORSO} className={styles.cloth} />
      <path className={styles.clothLit} d="M4 14 26 4C29 24 27 48 28 66 29 76 29 80 26 84 18 89 10 91 3 92Z" />
      <path className={styles.clothLow} d="M-25 20C-20 30 -20 44 -24 58L-26 58C-25 46 -25 32 -25 20ZM28 60C20 60 12 66 6 76 14 72 22 70 29 70ZM26 34C20 36 14 42 9 52 16 47 22 44 26 43Z" />
      <path className={styles.clothBright} d="M-20 70C-14 66 -8 65 -3 66 -8 69 -14 73 -20 76ZM-21 8C-17 14 -12 18 -5 20 -11 21 -18 18 -22 13ZM27 72C20 74 13 79 8 87 15 83 22 81 27 80Z" />
      <path className={styles.stitch} d="M0 22V92M4 21V91.500M10 27H22V38L16 41 10 38Z" />
      <path className={styles.button} d="M2 32V32M2 46V46M2 60V60M2 74V74" />
    </>
  );
}

function Sleeve({ d }: { d: string }) {
  return (
    <>
      <path d={d} className={styles.cloth} />
      <path className={styles.clothBright} d="M7 -7C15 -8 22 -6 28 -3 21 -3 13 -3 7 -4ZM22 5C28 3 33 4 36 6 31 7 26 8 22 8Z" />
      <path className={styles.clothLow} d="M10 6C16 3 24 0 30 1 24 3 17 7 12 9Z" />
      <path className={styles.stitch} d="M37 -7C39 -2 39 4 37 9" />
    </>
  );
}

const LENS_1 = "M310 560C309 548 318 536 340 531 365 526 396 526 418 533 436 539 443 550 442 566 441 588 430 611 409 624 388 634 356 634 338 621 320 607 311 582 310 560Z";
const LENS_2 = "M488 550C489 535 502 525 524 520 548 514 580 512 603 517 620 522 627 535 626 552 625 577 616 600 596 611 575 621 541 622 521 611 499 598 487 574 488 550Z";

/** Drawn over his photograph, in its pixels, then set on his neck. */
function Face() {
  return (
    <g transform="scale(0.192 0.174) rotate(4) translate(-478 -826)">
      <path d={HEAD} className={styles.head} />
      {/* The side away from the light, and under his chin. */}
      <path
        className={styles.shade}
        d="M309 560C312 610 318 660 328 700 342 752 372 806 424 838 462 856 520 852 552 826 520 834 470 832 440 806 408 782 392 760 380 742 356 712 342 640 338 560Z"
      />
      <path className={styles.shade} d="M641 588C652 600 650 640 640 668 636 640 636 610 641 588ZM292 620C300 640 304 660 306 684 296 672 290 646 292 620Z" />
      <Moving by="features">
        <path
          className={styles.shade}
          d="M318 500H632C628 520 622 534 610 540 580 526 540 528 508 540 490 552 484 560 476 556 462 548 452 552 446 566 440 596 424 620 414 640 408 652 414 662 428 662 446 660 462 664 474 664 446 676 408 668 396 654 400 634 420 606 424 584 400 560 350 552 324 566Z"
        />
        <path className={styles.stubble} d="M392 672C420 656 524 654 552 668 584 700 578 780 536 822 500 840 452 840 418 816 376 780 366 706 392 672Z" />
        {/* Nose, the creases a smile makes, and a day without shaving. */}
        <path className={styles.ink2} d="M420 645C430 637 444 642 452 650M492 646C500 639 512 640 518 645" />
        <Mouth is="smile">
          <path className={styles.shade} d="M394 668C376 680 366 700 374 722 380 706 388 694 404 688ZM556 654C574 668 582 690 574 712 566 696 562 686 548 676Z" />
          <path className={styles.ink2} d="M386 694C420 712 520 712 556 684" />
          <path className={styles.shade} d="M418 715C450 728 500 726 526 710 510 740 440 744 418 715ZM436 760C456 752 484 752 500 758 484 772 452 774 436 760Z" />
        </Mouth>
        <Mouth is="work">
          <path className={styles.ink2} d="M414 706C444 698 490 698 522 704" />
          <path className={styles.tongue} d="M494 702C498 726 526 728 526 704Z" />
          <path className={styles.shade} d="M436 752C456 744 484 744 500 750 484 764 452 766 436 752Z" />
        </Mouth>
        <Mouth is="oh">
          <path className={styles.ink2} d="M418 720C432 700 448 726 466 710 484 694 500 724 524 704" />
          <path className={styles.shade} d="M442 744C458 738 480 738 494 742 480 754 456 756 442 744Z" />
        </Mouth>
        <Mouth is="scream">
          <path className={styles.mouth} d="M404 690C426 668 530 662 556 682 580 720 566 786 530 806 496 822 446 820 420 802 388 776 386 718 404 690Z" />
          <path className={styles.tooth} d="M414 688C440 672 520 668 546 682 546 694 540 702 534 704 500 696 460 698 426 708 418 704 414 698 414 688Z" />
          <path className={styles.tongue} d="M424 792C438 758 520 752 540 786 520 818 446 818 424 792Z" />
        </Mouth>
        <Eye n={1} />
        <Eye n={2} />
      </Moving>
      <Moving by="hair">
        <path d={HAIR} className={styles.hairMass} />
        <path
          className={styles.hair}
          d="M288 440H660C660 480 654 520 642 552 636 536 630 522 622 502 608 518 590 526 566 530 574 518 574 508 570 496 548 520 520 530 490 530 502 518 506 508 504 498 478 526 448 538 414 538 430 524 436 514 434 504 406 532 376 544 344 550 358 534 364 522 364 510 342 530 326 552 314 592 306 560 296 500 288 440Z"
        />
        <path
          className={styles.hairLit}
          d="M430 300C360 330 306 380 290 462 312 404 360 350 430 300ZM470 306C420 352 372 410 356 494 392 424 430 364 470 306ZM508 302C500 360 470 430 440 498 494 440 520 372 508 302ZM556 316C580 370 580 440 562 496 602 440 604 370 556 316ZM602 338C640 380 652 430 648 492 664 430 654 374 602 338Z"
        />
      </Moving>
      <Moving by="features">
        <Moving by="glasses">
          <path className={styles.frame} d={`${LENS_1}${LENS_2}M440 548C456 538 474 536 490 541M311 550 288 546M626 534 648 526`} />
          <path className={styles.glint} d="M334 588 368 546M352 604 402 544M520 584 552 538" />
        </Moving>
      </Moving>
    </g>
  );
}

function Eye({ n }: { n: 1 | 2 }) {
  return (
    <Moving by={`eye${n}`}>
      <path className={styles.white} d="M-32 2C-22 -17 20 -19 32 0 22 15 -18 17 -32 2Z" />
      <Moving by={`iris${n}`}>
        <circle className={styles.hair} r={13.5} cy={-1} />
      </Moving>
      <path className={styles.lid} d="M-35 3C-22 -19 20 -22 35 0" />
    </Moving>
  );
}

function Shoe() {
  return (
    <>
      <path className={styles.shoe} d="M-9 -7C-3 -9 4 -9 9 -7 10 -3 14 -1 19 1 24 3 25 7 24 11H-9C-11 5 -11 -1 -9 -7Z" />
      <path className={styles.sole} d="M-10 7H24.6L24 11H-9Z" />
      <path className={styles.crease} d="M8 -5 4 -2M12 -2 8 1.500M16 0 12.500 3.500" />
    </>
  );
}

/* Hands: the wrist is at 0, 0 and the fingers run along x. Every finger is a
   round line drawn twice, edge first, so five fingers and a palm have one
   outline between them. */
function Digits({ d, w }: { d: string[]; w: number[] }) {
  return (
    <>
      {d.map((p, i) => <path key={i} d={p} className={styles.digitEdge} strokeWidth={w[i] + 3.4} />)}
      {d.map((p, i) => <path key={i} d={p} className={styles.digit} strokeWidth={w[i]} />)}
    </>
  );
}

function OpenHand() {
  return (
    <>
      <Digits
        d={["M1 0C6 0 10 1 14 1", "M14 -5C19 -9 24 -12 30 -14", "M16 -2C23 -4 29 -5 36 -5", "M16 2C23 3 29 4 35 5", "M14 6C19 8 24 11 29 13", "M7 -5C9 -11 11 -16 15 -21"]}
        w={[15, 6.2, 6.4, 6.2, 5.4, 6.4]}
      />
      <path className={styles.shade} d="M2 6.500C8 9 14 9 19 7 14 3 8 3 2 6.500Z" />
      <path className={styles.crease} d="M8 -4C12 -3 14 1 13 5M17 -5 20 -4.500M18.500 .5 21.500 .8M17 5 20 5.500" />
    </>
  );
}

/** Around the pen: thumb on this side of it, a finger along the top. */
function Grip() {
  return (
    <>
      <Digits
        d={["M0 1C5 1 10 2 15 3", "M14 -6C22 -10 30 -9 39 -4", "M8 6C16 11 24 10 34 4", "M12 11C18 15 23 15 27 12", "M8 12C12 17 17 18 21 16"]}
        w={[15, 6.6, 7, 6.2, 5.6]}
      />
      <path className={styles.shade} d="M3 8C8 12 14 14 20 13 16 9 9 7 3 8Z" />
      <path className={styles.crease} d="M12 -2C20 -5 28 -5 36 -1M14 7.500C20 8.500 26 7 32 3.500M20 14.500C23 14.500 25 13.500 27 12" />
    </>
  );
}

/** What is left of him: four fingers over an edge at y = 0. */
export function Fingers({ flip }: { flip?: boolean }) {
  const to = [9, 13, 14, 11];
  const x = [-14, -4.700, 4.700, 14];
  return (
    <g transform={flip ? "scale(-1 1)" : undefined}>
      {x.map((at, i) => (
        <g key={at}>
          <path className={styles.fingerEdge} d={`M${at} -5V${to[i]}`} />
          <path className={styles.finger} d={`M${at} -5V${to[i]}`} />
          <path className={styles.nail} d={`M${at} ${to[i] - 1.5}V${to[i] + 0.5}`} />
          <path className={styles.crease} d={`M${at - 2} 1.500H${at + 2}`} />
        </g>
      ))}
    </g>
  );
}

/** The pen tool, held like a pen. Its point is at 0, 0 and it faces right. */
export function Pen() {
  return (
    <>
      <path className={styles.barrel} d="M-132 -6.500 -52 -8.500V8.500L-132 6.500C-136 4 -136 -4 -132 -6.500Z" />
      <path className={styles.barrelLow} d="M-134.500 1.800 -52 2.500V8.500L-132 6.500C-133.500 5.500 -134.500 4 -134.500 1.800Z" />
      <path className={styles.ferrule} d="M-58 -9.500H-47V9.500H-58Z" />
      <path className={styles.nib} d="M0 0C-13 -6 -20 -13 -28 -17L-47 -10V10L-28 17C-20 13 -13 6 0 0Z" />
      <path className={styles.slit} d="M-3 0H-24" />
      <circle className={styles.hole} cx={-27} cy={0} r={3.4} />
    </>
  );
}

/** Finds the pieces once, and hands back what puts them in a pose. */
export function puppet(root: SVGElement) {
  const all = (attr: string, key: string) => [...root.querySelectorAll(`[${attr}="${key}"]`)];
  const paths = Object.keys(F.d).map((k) => [k as keyof typeof F.d, all("data-p", k)] as const);
  const moves = Object.keys(F.transform).map((k) => [k as Moves, all("data-t", k)] as const);
  const shows = Object.keys(F.show).map((k) => [k as Shows, all("data-v", k)] as const);
  return (pose: Pose) => {
    const f = figure(pose);
    for (const [k, els] of paths) for (const el of els) el.setAttribute("d", f.d[k]);
    for (const [k, els] of moves) for (const el of els) el.setAttribute("transform", f.transform[k]);
    for (const [k, els] of shows) {
      for (const el of els) {
        if (f.show[k]) el.removeAttribute("display");
        else el.setAttribute("display", "none");
      }
    }
  };
}
