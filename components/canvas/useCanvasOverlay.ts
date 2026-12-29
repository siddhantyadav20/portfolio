"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { CANVAS_MORPH } from "@/content/canvas";
import { pending } from "@/lib/pending";
import { canMorph, morph } from "@/lib/viewTransition";

/**
 * The canvas surface, on demand.
 *
 * The card that opens it is in the server's HTML. What is deferred is everything that
 * makes the board live: the camera, the chrome, and twelve widgets including
 * an 856-line drawing canvas and a terminal. None of it can run until someone
 * opens the canvas, and before this it was all in the homepage's first load.
 *
 * A plain dynamic `import()` rather than `next/dynamic`: the morph needs the
 * module *resolved* before `startViewTransition` runs, and awaiting a promise
 * is the only way to be sure of that. A Suspense fallback would be snapshotted
 * instead of the canvas.
 */
type SurfaceModule = typeof import("@/components/canvas/CanvasSurface");
export const loadSurface = (): Promise<SurfaceModule> =>
  import("@/components/canvas/CanvasSurface");

/**
 * The canvas opened out of a card, over the page that card is on: the
 * homepage's, and the new Craft page's. `card` wears `CANVAS_MORPH` as its
 * view-transition name while this is not `open`, and is what `morph()`
 * measures: the size of the journey is what sets the length of it.
 */
export function useCanvasOverlay(card: RefObject<HTMLElement | null>) {
  const [open, setOpen] = useState(false);
  /** Held in state rather than rendered through Suspense — see loadSurface. */
  const [Surface, setSurface] = useState<SurfaceModule["default"] | null>(null);

  const openCanvas = useCallback(async () => {
    // The surface has to be *loaded* before the transition starts, for the same
    // reason the case-study modal decodes its hero first: `morph` snapshots the
    // new state inside `flushSync`, and a component that has not arrived yet
    // renders nothing to snapshot. Awaiting here is the guarantee; hovering the
    // card has usually already fetched it.
    const mod = await pending(card.current, loadSurface());
    const update = () => {
      setSurface(() => mod.default);
      setOpen(true);
    };
    if (!canMorph()) {
      update();
      return;
    }
    morph(update, { name: CANVAS_MORPH, from: card.current, dir: "in" });
  }, [card]);

  const close = useCallback(() => {
    if (!canMorph()) {
      setOpen(false);
      return;
    }
    morph(() => setOpen(false), { name: CANVAS_MORPH, dir: "out" });
  }, []);

  /**
   * Arriving on a shared link, and Back closing the canvas.
   *
   * Deferred by a task rather than set during the effect: hydration has to
   * finish before the canvas mounts over the page, and a synchronous set here
   * is a cascading render React 19 rightly refuses.
   *
   * A timer rather than a frame, which is what this was first. Browsers
   * suspend requestAnimationFrame in a background tab, so a shared link opened
   * into one — the normal way people open links — would sit on the homepage
   * and never show the canvas at all. Timers still run.
   */
  useEffect(() => {
    const wanted = () =>
      new URLSearchParams(window.location.search).has("canvas");
    const t = wanted() ? window.setTimeout(() => setOpen(true), 0) : 0;
    const onPop = () => setOpen(wanted());
    window.addEventListener("popstate", onPop);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("popstate", onPop);
    };
  }, []);

  /**
   * The other ways `open` becomes true.
   *
   * The click path awaits the module itself, because it has a transition to
   * keep. A deep link and the Back button have neither, so they can simply
   * ask for the surface once they are already open and render it a frame
   * later. Without this they set `open` and nothing appeared.
   */
  useEffect(() => {
    if (!open || Surface) return;
    let cancelled = false;
    void loadSurface().then((m) => {
      if (!cancelled) setSurface(() => m.default);
    });
    return () => {
      cancelled = true;
    };
  }, [open, Surface]);

  /**
   * Push the state into the URL, so the canvas is shareable and Back closes it.
   *
   * The first run is skipped, and that is not defensive coding — it is a bug
   * this had. On mount `open` is false while the address bar may already say
   * `?canvas`; without the guard this effect saw them disagree, decided the
   * URL was wrong, and stripped the parameter before the deep-link timer above
   * could read it. A shared link opened the homepage and nothing else.
   */
  const synced = useRef(false);
  useEffect(() => {
    if (!synced.current) {
      synced.current = true;
      return;
    }
    const url = new URL(window.location.href);
    const has = url.searchParams.has("canvas");
    if (open === has) return;
    if (open) url.searchParams.set("canvas", "");
    else url.searchParams.delete("canvas");
    window.history.pushState(null, "", url);
  }, [open]);

  return { open, Surface, openCanvas, close };
}
