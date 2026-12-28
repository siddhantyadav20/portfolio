"use client";

import { useSyncExternalStore } from "react";
import { switched } from "@/components/home/ThemeToggle/switched";
import { readTheme, revealTheme, serverTheme, subscribeTheme, type Theme } from "@/lib/theme";
import look from "./look.module.css";
import styles from "./SiteHeader.module.css";

const HALVES: readonly { theme: Theme; icon: string; label: string }[] = [
  { theme: "light", icon: "/icons/sun-bold.svg", label: "Light mode" },
  { theme: "dark", icon: "/icons/moon-line.svg", label: "Dark mode" },
];

/**
 * The site's theme, in this page's clothes. The page opens in whatever the
 * device asks for; the decision is made before paint by lib/theme.ts, and the
 * pill below is placed by that same attribute so it is right on the first frame.
 *
 * On a phone only the half that would change something is shown.
 */
export default function ThemeSwitch() {
  const theme = useSyncExternalStore(subscribeTheme, readTheme, serverTheme);
  return (
    <div
      className={`${look.glass} ${styles.theme}`}
      role="group"
      aria-label="Colour theme"
      data-theme-at={theme}
    >
      <span className={styles.knob} aria-hidden="true" />
      {HALVES.map((half) => (
        <button
          key={half.theme}
          type="button"
          className={styles.half}
          data-half={half.theme}
          aria-label={half.label}
          aria-pressed={theme === half.theme}
          onClick={(e) => {
            if (theme === half.theme) return;
            switched(half.theme);
            revealTheme(half.theme, e.currentTarget);
          }}
        >
          <span
            className={`inkIcon ${styles.halfIcon}`}
            style={{ ["--icon" as string]: `url(${half.icon})` }}
          />
        </button>
      ))}
    </div>
  );
}
