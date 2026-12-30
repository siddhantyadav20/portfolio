import Chat from "@/components/chat";
import Ground from "@/components/draft/DraftHome/Ground";
import SmoothScroll from "@/components/interaction/SmoothScroll";
import look from "@/components/site/look.module.css";
import Found from "./Found";
import Hoops from "./Hoops";
import Mark from "./Mark";
import Me from "./Me";
import { Draw, Scratch, Stickers } from "./Small";
import Space from "./Space";
import Suturo from "./Suturo";
import Twine from "./Twine";
import styles from "./Craft.module.css";

/**
 * Craft: the things to play with, and somebody to ask about them.
 *
 * Figma GNfqkPjnEzbs5VrhiWkgXS, the frame to the right of the homepage's. Its
 * browser bar is the mockup's, so y here is Figma's y less 52. The header is
 * the layout's. The frame has the chat, the WorkSpace and Hoops, and they are
 * where it has them; the rest is built round those two.
 *
 * Every card does something by itself, has one thing to do in it, and says
 * what that is. The big ones open into the whole of the thing, here.
 *
 * To add something: another `card` in the list. The rows are 852 across, 48
 * apart both ways, and a card on a phone is the width of the page.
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
          <Space />
          <Mark />
          <Hoops />
          <Found />
          <Me />
          <Suturo />
          <Scratch />
          <Stickers />
          <Draw />
          <Twine />
        </div>
      </div>
    </main>
  );
}
