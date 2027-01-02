import type { Metadata } from "next";
import About from "@/components/about";

export const metadata: Metadata = {
  title: "About",
  alternates: { canonical: "/temp/about" },
};

/** The record and the fixture on it are live, so it is made again now and then. */
export const revalidate = 300;

export default function AboutPage() {
  return <About />;
}
