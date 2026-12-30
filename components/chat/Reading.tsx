"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { isStudy } from "@/components/site/sections";
import { DEEDS, type Deed } from "./context";
import { did, done } from "./visit";

/** Keeps how far down each case study somebody has got. */
export default function Reading() {
  const path = usePathname();
  useEffect(() => {
    const deed = `read:${path.split("/").pop()}` as Deed;
    if (!isStudy(path) || !DEEDS.includes(deed)) return;
    // Now and then is enough, and is nothing for a scroll to wait on.
    const t = window.setInterval(() => {
      const all = document.documentElement.scrollHeight - innerHeight;
      const at = all > 0 ? Math.min(100, Math.round((scrollY / all) * 100)) : 0;
      if (!document.hidden && at > done(deed)) did(deed, at);
    }, 1500);
    return () => window.clearInterval(t);
  }, [path]);
  return null;
}
