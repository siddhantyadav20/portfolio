import Image from "next/image";
import Ground from "@/components/draft/DraftHome/Ground";
import SmoothScroll from "@/components/interaction/SmoothScroll";
import look from "@/components/site/look.module.css";
import { HOOPS } from "@/components/site/sections";
import { GameIcon } from "./icons";
import { SOFT } from "./pictures";
import Space from "./Space";
import Talk from "./Talk";
import styles from "./Craft.module.css";

/**
 * Craft: the things to play with, and somebody to ask about them.
 *
 * Figma GNfqkPjnEzbs5VrhiWkgXS, the frame to the right of the homepage's. Its
 * browser bar is the mockup's, so y here is Figma's y less 52. The header is
 * the layout's.
 *
 * To add something: another `card` in the list, 48 under the last.
 */
export default function Craft() {
  return (
    <main id="main" className={`${look.tokens} ${styles.page}`}>
      <Ground />
      <SmoothScroll />
      <div className={styles.frame}>
        <h1 className="srOnly">Craft</h1>
        <Talk />
        <div className={styles.things}>
          <Space />
          <article className={`${styles.card} ${styles.hoops}`} data-press="">
            <Image
              src="/media/craft/hoops.webp"
              alt=""
              width={1318}
              height={1017}
              unoptimized
              placeholder="blur"
              blurDataURL={SOFT.hoops}
              preload
              className={styles.picture}
            />
            <h2 className={styles.title}>HOOPS</h2>
            <p className={styles.line}>A 3v3 basketball game</p>
            <span className={`${look.glass} ${styles.live}`}>
              <span className={styles.dot} />
              LIVE
            </span>
            <a
              href={HOOPS}
              target="_blank"
              rel="noreferrer"
              className={`${look.glass} ${styles.pill} ${styles.play}`}
            >
              <GameIcon className={styles.pillIcon} />
              Play Now
              <span className={styles.reach} />
              <span className="srOnly"> (opens in a new tab)</span>
            </a>
          </article>
        </div>
      </div>
    </main>
  );
}
