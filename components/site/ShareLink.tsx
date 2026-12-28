"use client";

import { ShareNote } from "@/components/work/StudyShare";
import { useShare } from "@/components/work/StudyShare/useShare";
import look from "./look.module.css";
import styles from "./SiteHeader.module.css";

/** The page's own address for itself, which outlasts wherever it is being read. */
const canonical = () =>
  document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href ?? window.location.href;

/** Copies the case study's link. Always there, and only seen on a case study,
 *  so that it can come and go with the rest of the header. */
export default function ShareLink({ shown }: { shown: boolean }) {
  const { copied, failed, share } = useShare(canonical);
  return (
    <div className={styles.shareSlot} data-shown={shown || undefined} inert={!shown}>
      <button
        type="button"
        className={`${look.glass} ${styles.share}`}
        aria-label="Copy a link to this case study"
        data-copied={copied || undefined}
        onClick={share}
      >
        <span
          className={`inkIcon ${styles.shareIcon}`}
          style={{ ["--icon" as string]: "url(/icons/export.svg)" }}
        />
        <svg className={styles.shareTick} viewBox="0 0 20 20" aria-hidden="true">
          <path d="m4.6 10.6 3.5 3.5 7.3-7.4" pathLength={1} />
        </svg>
      </button>
      <div className={styles.shareNote}>
        <ShareNote copied={copied} failed={failed} />
      </div>
    </div>
  );
}
