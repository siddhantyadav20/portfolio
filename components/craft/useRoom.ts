"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { Remark } from "@/components/chat/talk";
import { useStay } from "@/components/chat/useStay";
import { canMorph, morph } from "@/lib/viewTransition";

/** The window's own history, without that of the frames in it. Newer than the
    types are, and than some browsers. */
type Navigation = { canGoBack: boolean; back: () => unknown };
const ownHistory = () => (window as unknown as { navigation?: Navigation }).navigation;

/**
 * Something opened out of its card and over the page, and put back into it.
 *
 * `name` is the card's view-transition name while this is shut, and the
 * room's while it is open; it needs its rules in globals.css. It is also in
 * the address, as `?name`, so it can be linked to and Back closes it.
 */
export function useRoom(name: string, key: Remark, card: RefObject<HTMLElement | null>) {
  const [open, setOpen] = useState(false);
  useStay(open, key);
  /** Whether the entry before this one is the page without the room. */
  const pushed = useRef(false);
  /** How long history was then: longer, and what is in the room has moved. */
  const depth = useRef(0);

  const show = useCallback(
    (to: boolean) => {
      const update = () => setOpen(to);
      if (!canMorph()) update();
      else morph(update, { name, from: to ? card.current : null, dir: to ? "in" : "out" });
    },
    [card, name],
  );

  useEffect(() => {
    const wanted = () => new URLSearchParams(window.location.search).has(key);
    // After hydration, and not on a frame: a tab opened in the background has none.
    const t = wanted() ? window.setTimeout(() => setOpen(true), 0) : 0;
    const moved = () => {
      pushed.current = wanted();
      depth.current = window.history.length;
      show(wanted());
    };
    window.addEventListener("popstate", moved);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("popstate", moved);
    };
  }, [key, show]);

  const enter = useCallback(() => {
    const url = new URL(window.location.href);
    url.searchParams.set(key, "");
    window.history.pushState(null, "", url);
    pushed.current = true;
    depth.current = window.history.length;
    show(true);
  }, [key, show]);

  /* Out the way it came in, so Back afterwards leaves Craft and does not open
     the room again. Arrived at by its address, there is nothing to go back to.
     A site in the room puts its own pages in the same history, and plain back()
     would only turn one of those. */
  const leave = useCallback(() => {
    if (pushed.current) {
      const own = ownHistory();
      if (own?.canGoBack) {
        own.back();
        return;
      }
      if (window.history.length === depth.current) {
        window.history.back();
        return;
      }
      pushed.current = false;
    }
    const url = new URL(window.location.href);
    url.searchParams.delete(key);
    window.history.replaceState(null, "", url);
    show(false);
  }, [key, show]);

  return { open, enter, leave };
}
