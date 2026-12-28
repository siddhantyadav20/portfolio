"use client";

import GlassAction from "@/components/primitives/GlassAction";
import { useShare } from "./useShare";
import styles from "./StudyShare.module.css";

/**
 * Figma 258:9690 — the Share disc, alone at the top left of a case study.
 *
 * Both surfaces wear it, which is the reason it is its own file. It used to
 * live inside `CaseStudyModal`, so the `/work/<slug>` route — the surface a
 * shared link actually opens — had no way to hand the link on again. The note
 * that used to stand where this now renders argued the address bar was enough;
 * it is not the same thing, because the modal's own button is what taught the
 * reader that a study is shareable, and the route is where most readers arrive.
 *
 * `"use client"` for the clipboard, and nothing else — the route stays a
 * server component and this is the only island in its chrome.
 */
export default function StudyShare() {
  const { copied, failed, share } = useShare(here);

  return (
    <>
      <GlassAction label="Copy a link to this case study" onClick={share}>
        {copied ? (
          <TickGlyph />
        ) : (
          <span
            className="inkIcon"
            style={{
              ["--icon" as string]: "url(/icons/export.svg)",
              width: 24,
              height: 24,
            }}
          />
        )}
      </GlassAction>

      <ShareNote copied={copied} failed={failed} />
    </>
  );
}

/* Whatever the address bar says, which on the route is already `/work/<slug>`
   and which `useStudyUrl` has made `/work/<slug>` inside the modal. This used
   to build `/?study=<slug>` by hand, and that URL serves the homepage to every
   crawler and link-preview bot: a case study pasted into Slack previewed as the
   homepage. */
const here = () => window.location.href;

/** What came of it, for the two cases the button itself cannot say. */
export function ShareNote({ copied, failed }: { copied: boolean; failed: string | null }) {
  return (
    <>
      {/* Only drawn when the copy was refused — the browser can deny the
          clipboard and there is no asking it twice, so the URL itself is the
          fallback and it is selectable. */}
      {failed && (
        <span className={`${styles.fallback} squircle`}>
          <span className={styles.fallbackLabel}>
            Your browser blocked the copy. Here is the link:
          </span>
          <code className={styles.fallbackUrl}>{failed}</code>
        </span>
      )}

      {/* The confirmation, in a region that exists before there is anything to
          say. The button's own name never changes — a label changing
          underneath the control you are already focused on is not reliably
          re-read. */}
      <span className="srOnly" role="status">
        {copied ? "Link copied to clipboard" : ""}
        {failed ? `Copying was blocked. The link is ${failed}` : ""}
      </span>
    </>
  );
}

/** Shown for two seconds after a copy. Inline because it swaps in and out of
 *  the same button as the export glyph, and a changing `src` flickers. */
export function TickGlyph() {
  return (
    <svg width="24" height="24" viewBox="0 0 20 20" aria-hidden="true">
      <path
        d="M8.06 14.2a.94.94 0 0 1-.66-.28l-3.2-3.2a.94.94 0 1 1 1.33-1.32l2.53 2.53 6.4-6.4a.94.94 0 1 1 1.33 1.33l-7.07 7.06a.94.94 0 0 1-.66.28z"
        fill="currentColor"
      />
    </svg>
  );
}
