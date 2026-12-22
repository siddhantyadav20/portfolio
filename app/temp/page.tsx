import type { Metadata } from "next";
import DraftHome from "@/components/draft/DraftHome";

/**
 * A draft of the next homepage — Figma "Homepage - Desktop" (444:1002).
 *
 * Live at /temp so it can be tested on real devices while `/` stays as it is.
 * It is unlisted, not private: nothing links here, it is not in the sitemap and
 * search engines are told not to keep it, but anyone with the address can open
 * it. Delete this folder when the draft becomes the homepage.
 */
export const metadata: Metadata = {
  title: "Homepage draft",
  robots: { index: false, follow: false },
  alternates: { canonical: "/temp" },
};

export default function TempPage() {
  return <DraftHome />;
}
