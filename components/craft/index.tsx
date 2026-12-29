import Ground from "@/components/draft/DraftHome/Ground";
import SmoothScroll from "@/components/interaction/SmoothScroll";
import look from "@/components/site/look.module.css";
import Hoops from "./Hoops";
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
          <Hoops />
        </div>
      </div>
    </main>
  );
}
