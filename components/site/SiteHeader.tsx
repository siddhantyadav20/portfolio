"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type MouseEvent } from "react";
import { escapeFromField } from "@/lib/modalShell";
import { BriefcaseIcon, CraftIcon } from "./icons";
import ProfileCard from "./ProfileCard";
import { ABOUT, CRAFT, WORK, isStudy } from "./sections";
import ShareLink from "./ShareLink";
import ThemeSwitch from "./ThemeSwitch";
import { useReading } from "./useReading";
import look from "./look.module.css";
import styles from "./SiteHeader.module.css";

/**
 * The header, once, above every page.
 *
 * It is mounted by the layout and not by the pages, so it does not go away
 * between them: what changes from one to the next is animated and not replaced.
 *
 * On a case study it also gets out of the way. The card folds to its logo as
 * soon as the page moves, because full size it lies across the text; and going
 * down, the rest folds to the lit tab, which is the way back. Going up brings
 * the tabs back, and the top brings back the card.
 */
export default function SiteHeader() {
  const path = usePathname();
  const router = useRouter();
  const study = isStudy(path);
  /** Already there: the top of it. */
  const toTop = (here: string) => (e: MouseEvent) => {
    if (path !== here || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const [open, setOpen] = useState(false);
  const { away, down } = useReading(study, () => setOpen(false));

  // The card is put away between pages: the next one is there to be seen.
  const [at, setAt] = useState(path);
  if (at !== path) {
    setAt(path);
    setOpen(false);
  }

  // Escape, once everything on top of the page has had its turn at it.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (document.documentElement.hasAttribute("data-modal-open")) return;
      if (open) setOpen(false);
      else if (study && !escapeFromField()) router.push(WORK);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, study, router]);

  return (
    <div className={styles.bar}>
      <header
        className={`${look.tokens} ${styles.header}`}
        data-study={study || undefined}
        data-craft={path === CRAFT || undefined}
        data-away={away || undefined}
        data-down={down || undefined}
      >
        <ProfileCard open={open} onToggle={() => setOpen((was) => !was)} />
        <div className={styles.controls}>
          <ShareLink shown={study} />
          <nav className={`${look.glass} ${styles.nav}`} aria-label="Primary">
            <Link
              href={WORK}
              className={styles.tab}
              aria-current={path === WORK ? "page" : study ? "true" : undefined}
              onClick={toTop(WORK)}
            >
              <BriefcaseIcon className={styles.tabIcon} />
              <span className={styles.tabName}>Work</span>
            </Link>
            <Link
              href={CRAFT}
              className={styles.tab}
              aria-current={path === CRAFT ? "page" : undefined}
              onClick={toTop(CRAFT)}
            >
              <CraftIcon className={styles.tabIcon} />
              <span className={styles.tabName}>Craft</span>
            </Link>
            <Link
              href={ABOUT}
              className={styles.tab}
              aria-current={path === ABOUT ? "page" : undefined}
              onClick={toTop(ABOUT)}
            >
              <Image
                src="/media/draft-home/about.jpg"
                alt=""
                width={16}
                height={16}
                unoptimized
                className={`${styles.tabIcon} ${styles.face}`}
              />
              <span className={styles.tabName}>About</span>
            </Link>
          </nav>
          <ThemeSwitch />
        </div>
      </header>
    </div>
  );
}
