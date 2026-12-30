"use client";

import Link from "next/link";
import type { MouseEvent } from "react";
import { CRAFT } from "@/components/site/sections";
import { PLACES } from "./places";

/** Under an answer that is about somewhere: the way there. */
export default function Go({ to, className, button }: { to: string; className: string; button: string }) {
  if (!Object.hasOwn(PLACES, to)) return null;
  const { href, label, room, external } = PLACES[to];

  /* On Craft already, there is no page to go to: the thing is opened here, the
     way Back and Forward would open it, or scrolled to. */
  const here = (e: MouseEvent) => {
    if (window.location.pathname !== CRAFT || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const spot = document.getElementById(href.split("#")[1] ?? "");
    if (!room && !spot) return;
    e.preventDefault();
    if (spot) {
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      spot.scrollIntoView({ block: "center", behavior: calm ? "instant" : "smooth" });
    } else if (window.location.search !== new URL(href, window.location.href).search) {
      window.history.pushState(null, "", href);
      window.dispatchEvent(new PopStateEvent("popstate"));
    }
  };

  return (
    <span className={className}>
      {external ? (
        <a href={href} target="_blank" rel="noreferrer" className={button}>{label}</a>
      ) : (
        <Link href={href} onClick={here} className={button}>{label}</Link>
      )}
    </span>
  );
}
