"use client";

import { useEffect } from "react";
import { readTheme, subscribeTheme } from "@/lib/theme";

const GROUND = { light: "#f2f2f1", dark: "#222222" } as const;

/**
 * Carries the page's background past its own box: into the overscroll at both
 * ends, the scrollbar's gutter, and the browser's toolbar. All three belong to
 * <html>, which otherwise wears the live site's colour.
 *
 * A <style> rather than a rule in the module, because a module's rules stay
 * loaded after a client navigation and this has to leave with the page.
 */
export default function Ground() {
  useEffect(() => {
    const metas = () => document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
    const before = [...metas()].map((meta) => [meta, meta.content] as const);
    // After `paintChrome`, which has just written the live site's colour.
    const paint = () => {
      for (const meta of metas()) meta.content = GROUND[readTheme()];
    };
    paint();
    const off = subscribeTheme(paint);
    return () => {
      off();
      for (const [meta, was] of before) meta.content = was;
    };
  }, []);

  return (
    <style>{`html,body{background:${GROUND.light}!important}html[data-theme="dark"],html[data-theme="dark"] body{background:${GROUND.dark}!important}`}</style>
  );
}
