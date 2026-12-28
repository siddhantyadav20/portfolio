"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { studyAt } from "@/components/site/sections";

/**
 * Keeps a reader inside the test. The case studies offer each other at their
 * public addresses, which still have the old header; this sends those clicks to
 * the same study here. Goes when /temp does.
 */
export default function Detour() {
  const router = useRouter();
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element ? e.target.closest("a") : null;
      const to = link?.getAttribute("href")?.match(/^\/work\/([^/?#]+)/);
      if (!to) return;
      e.preventDefault();
      router.push(studyAt(to[1]));
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);
  return null;
}
