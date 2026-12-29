import type { Metadata } from "next";
import Craft from "@/components/craft";

export const metadata: Metadata = {
  title: "Craft",
  alternates: { canonical: "/temp/craft" },
};

export default function CraftPage() {
  return <Craft />;
}
