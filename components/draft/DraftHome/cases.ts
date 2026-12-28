import { studyAt } from "@/components/site/sections";

/**
 * Everything the Work page says about its four pieces of work, in one place.
 *
 * TRAILERS. A study with a `film` plays it; one without shows its `still` with
 * a slow drift. To add a trailer, put the file in public/media/draft-home and
 * name it here. 16:9, silent, 10 to 20 seconds, about 3MB; keep the top corners
 * and the bottom third calm, because the header and the words sit there.
 */

/** The heading types these in turn, then rests on the first. Verbs, so each one
 *  finishes the sentence "I ___." */
export const WORDS = ["design", "prototype", "code", "ship", "own products", "lead"] as const;

/** What the dots arrange themselves into. See dots.ts. */
export type Shape =
  | { readonly kind: "disc" }
  | { readonly kind: "lost"; readonly n: number }
  | { readonly kind: "core"; readonly n: number }
  | { readonly kind: "race"; readonly slow: number; readonly fast: number }
  | { readonly kind: "block" }
  | { readonly kind: "cut"; readonly share: number }
  | { readonly kind: "clusters"; readonly n: number; readonly lit?: number }
  | { readonly kind: "ball" };

export type Beat = {
  readonly figure: string;
  readonly line: string;
  readonly shape: Shape;
};

export type Case = {
  readonly id: string;
  readonly title: string;
  readonly tags: readonly string[];
  /** One entry per line on a wide screen; run together on a phone. */
  readonly blurb: readonly string[];
  readonly film?: string;
  readonly still: string;
  /** The colour its progress border and its lit dots take. */
  readonly accent: string;
  readonly cta:
    | { readonly label: string; readonly href: string; readonly external?: boolean }
    | { readonly label: string; readonly href?: undefined };
  /** How many dots the film breaks into. */
  readonly dots: number;
  readonly beats: readonly Beat[];
};

const media = (file: string) => `/media/draft-home/${file}`;

export const CASES: readonly Case[] = [
  {
    id: "winspect",
    title: "WINspect",
    tags: ["SaaS", "PropTech", "Product Design", "2023 - Now"],
    blurb: [
      "How I launched & maintained a report writing ecosystem",
      "for home inspectors based in US",
    ],
    film: media("hero.mp4"),
    still: media("hero-poster.jpg"),
    accent: "#8ec5ff",
    cta: { label: "Read Case Study", href: studyAt("inspection-photos") },
    /* One dot per inspector, which is why it is this number exactly. */
    dots: 12397,
    beats: [
      {
        figure: "12,397",
        line: "inspectors moved off a decade-old tool. Each dot is one of them.",
        shape: { kind: "disc" },
      },
      {
        figure: "0.2%",
        line: "went back. These 25 dots.",
        shape: { kind: "lost", n: 25 },
      },
      {
        figure: "1,113",
        line: "inspections happen on it every day, drawn at the same scale.",
        shape: { kind: "core", n: 1113 },
      },
      {
        figure: "~43 mins",
        line: "to write a report, down from about 4 hours. Ten minutes pass every second. Feel free to wait for the old way.",
        shape: { kind: "race", slow: 240, fast: 43 },
      },
    ],
  },
  {
    id: "winconnect",
    title: "WINconnect",
    tags: ["SaaS", "CRM", "Product Design", "2026"],
    blurb: [
      "One place to run an inspection business,",
      "from the first order to the signed agreement",
    ],
    still: media("winconnect.jpg"),
    accent: "#5ad1c0",
    cta: { label: "Case study coming soon" },
    dots: 10000,
    beats: [
      {
        figure: "One order",
        line: "This is all the time it used to take to create one.",
        shape: { kind: "block" },
      },
      {
        figure: "30%",
        line: "of it is gone. That happens again on every order.",
        shape: { kind: "cut", share: 0.3 },
      },
    ],
  },
  {
    id: "suturo",
    title: "Suturo",
    tags: ["HealthTech", "Design + Code", "India", "2026"],
    blurb: [
      "Shows doctors in India where ranks like theirs",
      "were actually allotted a seat, straight from the source",
    ],
    still: media("suturo.jpg"),
    accent: "#8fd3e0",
    cta: { label: "Open Suturo", href: "https://suturo.vercel.app", external: true },
    dots: 10810,
    beats: [
      {
        figure: "1,08,102",
        line: "verified records, read from official PDFs. Each dot is ten.",
        shape: { kind: "disc" },
      },
      {
        figure: "19 of 36",
        line: "states and union territories covered so far.",
        shape: { kind: "clusters", n: 36, lit: 19 },
      },
    ],
  },
  {
    id: "hoops",
    title: "Hoops 3v3",
    tags: ["Game", "Browser", "Design + Code", "2026"],
    blurb: [
      "Street basketball in a browser tab: two teammates,",
      "three opponents and a ball that behaves like one",
    ],
    still: media("hoops-3v3.jpg"),
    accent: "#ffb067",
    cta: { label: "Tip-off soon" },
    dots: 9000,
    beats: [
      {
        figure: "120",
        line: "times a second, the game works out where the ball is.",
        shape: { kind: "ball" },
      },
      {
        figure: "9",
        line: "players to pick from. Three guards, three forwards, three centres.",
        shape: { kind: "clusters", n: 9 },
      },
    ],
  },
];
