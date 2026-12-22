"use client";

import { useEffect } from "react";

const GROUND = "#222222";

/**
 * Carries the draft's background past the page's own box: into the overscroll
 * at both ends, the scrollbar's gutter, and the browser's toolbar. All three
 * belong to <html>, which otherwise wears the live site's colour.
 *
 * A <style> rather than a rule in the module, because a module's rules stay
 * loaded after a client navigation and this has to leave with the page.
 */
export default function Ground() {
  useEffect(() => {
    // The first one is the one browsers read. See lib/theme.ts.
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) return;
    const before = meta.content;
    meta.content = GROUND;
    return () => {
      meta.content = before;
    };
  }, []);

  return <style>{`html{background:${GROUND}!important;color-scheme:dark!important}body{background:${GROUND}!important}`}</style>;
}
