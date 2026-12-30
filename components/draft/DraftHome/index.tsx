import { showing } from "@/components/chat/visit";
import SmoothScroll from "@/components/interaction/SmoothScroll";
import look from "@/components/site/look.module.css";
import Footer from "./Footer";
import Ground from "./Ground";
import Loader from "./Loader";
import Stage from "./Stage";
import TypedWord from "./TypedWord";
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
    <>
      <main id="main" className={`${look.tokens} ${styles.page}`}>
        <Ground />
        <SmoothScroll />
        <div className={styles.lead} data-draft-lead="" {...showing("top")}>
          <h1 className={styles.hello}>
            Hi, I’m Siddhant. I <TypedWord />
          </h1>
          <p className={styles.about}>
            I am a self taught designer with over 5 years of experience.
            <br className={styles.wide} />{" "}
            I am good with understanding complex problems by finding
            <br className={styles.wide} />{" "}
            root causes to then design and deliver with code.
          </p>
        </div>

        <Stage />
        <Footer />
      </main>
      <Loader />
    </>
  );
}
