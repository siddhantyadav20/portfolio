import Chat from "@/components/chat";
import Ground from "@/components/draft/DraftHome/Ground";
import SmoothScroll from "@/components/interaction/SmoothScroll";
import look from "@/components/site/look.module.css";
import Found from "./Found";
import Hoops from "./Hoops";
import Mark from "./Mark";
import Me from "./Me";
import Space from "./Space";
import Suturo from "./Suturo";
import Twine from "./Twine";
import styles from "./Craft.module.css";

/**
 * Craft: the things to play with, and somebody to ask about them.
 *
 * Figma GNfqkPjnEzbs5VrhiWkgXS, the frame to the right of the homepage's. Its
 * browser bar is the mockup's, so y here is Figma's y less 52. The header is
 * the layout's and the chat is the frame's; the rest is hung like a gallery,
 * which is not. Few things, big, with nothing written on them but the one thing
 * to do, and under each what it is and one fact about how it is made.
 *
 * To add something: another Piece, the whole 852 across or half of it. It has
 * to earn its place. What is on the canvas already is not shown here again.
 */
export default function Craft() {
  return (
    <main id="main" className={`${look.tokens} ${styles.page}`}>
      <Ground />
      <SmoothScroll />
      <div className={styles.frame}>
        <h1 className="srOnly">Craft</h1>
        <Chat where="craft" />
        <div className={styles.things}>
          <Hoops />
          <Found />
          <Me />
          <Suturo />
          <Space />
          <Mark />
          <Twine />
        </div>
      </div>
    </main>
  );
}
