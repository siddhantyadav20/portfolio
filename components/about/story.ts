import { CRAFT, studyAt } from "@/components/site/sections";
import type { StageName } from "./gear";

/* What the About page says. Every fact in it is from his CV or from what the site
   already said; where those two disagree it says neither. */

export const INTRO = [
  "I’m a product designer who likes ambiguous, gnarly problems. Five years in, I still enjoy the details most, and bringing order to chaos.",
  "By day I design the software that home inspectors across the US write their reports with.",
] as const;

export type Chapter = {
  id: StageName;
  place: string;
  when: string;
  /** The year it began, which is what is counted to. */
  from: number;
  text: string;
  link?: { label: string; href: string };
};

export const CHAPTERS: readonly Chapter[] = [
  {
    id: "university",
    place: "Delhi University",
    when: "2018 to 2021",
    from: 2018,
    text: "Three years of computer science. In the last of them I started reading up on UX, on my own.",
  },
  {
    id: "likeminds",
    place: "LikeMinds",
    when: "2021 to 2022",
    from: 2021,
    text: "My first job as a designer, on a platform for running your own community. I designed the chat, the events and the tools to look after it all.",
  },
  {
    id: "mistry",
    place: "Mistry.Store",
    when: "2022 to 2023",
    from: 2022,
    text: "The founding designer of a shop for building materials: over 200 brands, for builders, contractors and interior designers. We cut the time it took to process an order by 60%.",
  },
  {
    id: "win",
    place: "WIN",
    when: "2023 to now",
    from: 2023,
    text: "Home inspectors look a house over and then write it all up, which used to take them hours. With the app I designed it takes about 40 minutes.",
    link: { label: "Read the case study", href: studyAt("inspection-photos") },
  },
];

export const POWERS = [
  {
    title: "Structure in ambiguity",
    text: "I like making a complicated situation easier for other people to find their way around.",
    proof: { label: "Finding signal in 104,122 remarks", href: studyAt("search"), image: "/media/search.png", at: "50% 0%" },
  },
  {
    title: "Storytelling",
    text: "I take complicated ideas and turn them into stories that are easy to follow, with animation and pictures.",
    proof: { label: "Found, a mystery on a lost phone", href: `${CRAFT}?found`, image: "/found/wallpaper.jpg", at: "50% 62%" },
  },
  {
    title: "Design and development",
    text: "I know what software can and can’t do, and I get in the trenches with my devs: small bugs in production, code reviews on GitHub.",
    proof: { label: "Hoops, a game I coded", href: `${CRAFT}?hoops`, image: "/media/craft/hoops.webp", at: "50% 50%" },
  },
] as const;

export const OFF = {
  title: "Out of office",
  text: "Football, basketball and video games. Cooking, photography, trivia and crosswords. And this, right now:",
  photos: [
    { src: "/media/workspace/photos/me-table.jpg", alt: "Siddhant at a table in the sun, glasses off", at: "50% 42%" },
    { src: "/media/workspace/photos/cat-shop.jpg", alt: "A ginger cat on the steps of a shop, looking round", at: "50% 56%" },
  ],
} as const;
