import Image from "next/image";
import Link from "next/link";
import Ground from "./Ground";
import HeroCard from "./HeroCard";
import ProfileCard from "./ProfileCard";
import { BriefcaseIcon, CraftIcon } from "./icons";
import styles from "./DraftHome.module.css";

/**
 * Figma 444:1002, "Homepage - Desktop", 1440x820.
 *
 * Every number in the stylesheet is a design pixel times `--u`, so at a 1440
 * viewport one design pixel is one CSS pixel and either side of it the frame
 * scales as a piece, the way the live homepage does.
 *
 * The frame is drawn inside a Safari window. That is the mockup's, not the
 * page's, so the page starts at the bar's bottom edge: y here is Figma's y
 * less 52.
 */
export default function DraftHome() {
  return (
    <main id="main" className={styles.page}>
      <Ground />
      <header className={styles.header}>
        <ProfileCard />
        <div className={styles.controls}>
          <nav className={`${styles.glass} ${styles.nav}`} aria-label="Primary">
            <span className={styles.tab} aria-current="page">
              <BriefcaseIcon className={styles.tabIcon} />
              <span className={styles.tabName}>Work</span>
            </span>
            <Link href="/canvas" className={styles.tab}>
              <CraftIcon className={styles.tabIcon} />
              <span className={styles.tabName}>Craft</span>
            </Link>
            <span className={styles.tab}>
              <Image
                src="/media/draft-home/about.jpg"
                alt=""
                width={16}
                height={16}
                unoptimized
                className={`${styles.tabIcon} ${styles.face}`}
              />
              <span className={styles.tabName}>About</span>
            </span>
          </nav>
          {/* Dark is the only theme drawn so far, so this shows a state and
              does not offer the other one. */}
          <div className={`${styles.glass} ${styles.theme}`} role="img" aria-label="Dark theme">
            <span className={styles.half}>
              <span
                className={`inkIcon ${styles.sun}`}
                style={{ ["--icon" as string]: "url(/icons/sun-bold.svg)" }}
              />
            </span>
            <span className={styles.half} data-on="">
              <span
                className={`inkIcon ${styles.moon}`}
                style={{ ["--icon" as string]: "url(/icons/moon-line.svg)" }}
              />
            </span>
          </div>
        </div>
      </header>

      <div className={styles.lead}>
        <h1 className={styles.hello}>
          Hi, I’m Siddhant. I <em>design.</em>
        </h1>
        <p className={styles.about}>
          I am a self taught designer with over 5 years of experience.
          <br />
          I am good with understanding complex problems by finding
          <br />
          root causes to then design and deliver with code.
        </p>
      </div>

      <HeroCard />
    </main>
  );
}
