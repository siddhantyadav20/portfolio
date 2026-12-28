import { WORK } from "@/components/site/sections";

/**
 * Whether the opening is still on screen, and who is waiting for it.
 *
 * The page's own script puts `data-draft-boot` on <html> before first paint on
 * a first visit. The loader takes it off, and says so, once the logo has landed.
 */
export const BOOT = "data-draft-boot";
export const SEEN = "sy-work-seen-v1";
/** Him. See scripts/figure/build.mjs. */
export const FIGURE = "/media/draft-home/figure.bin";
const DONE = "sy-draft-arrived";

/** Runs before paint. `?loader` plays it again, for looking at it. If the page's
 *  code never arrives to run the opening, the cover comes off by itself. */
export const BOOT_SCRIPT = `try{if(location.pathname.replace(/\\/$/,"")!=="${WORK}")throw 0;var n=performance.getEntriesByType("navigation")[0],q=/[?&]loader\\b/.test(location.search);if(!matchMedia("(prefers-reduced-motion: reduce)").matches&&(q||(!localStorage.getItem("${SEEN}")&&!(n&&n.type==="back_forward"))))document.documentElement.setAttribute("${BOOT}",""),window.__him=fetch("${FIGURE}"),window.__him.catch(function(){}),setTimeout(function(){var d=document.documentElement;d.getAttribute("${BOOT}")===""&&d.removeAttribute("${BOOT}")},9e3)}catch(e){}`;

export const booting = () => document.documentElement.hasAttribute(BOOT);

export function arrive() {
  document.documentElement.removeAttribute(BOOT);
  try {
    localStorage.setItem(SEEN, "1");
  } catch {
    // Private mode. They will see it again, which is not the end of the world.
  }
  window.dispatchEvent(new Event(DONE));
}

/** Now, or once the opening is over. Returns the way to stop waiting. */
export function afterArrival(fn: () => void): () => void {
  if (!booting()) {
    fn();
    return () => {};
  }
  window.addEventListener(DONE, fn, { once: true });
  return () => window.removeEventListener(DONE, fn);
}
