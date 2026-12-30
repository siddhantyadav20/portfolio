"use client";

import Image from "next/image";
import { useRef } from "react";
import { thing } from "@/components/chat/visit";
import look from "@/components/site/look.module.css";
import { HOOPS } from "@/components/site/sections";
import craft from "../Craft.module.css";
import { GameIcon } from "../icons";
import { SOFT } from "../pictures";
import { useRoom } from "../useRoom";
import Court from "./Court";
import Room from "./Room";

const NAME = "hoops-frame";

/**
 * Hoops: a shot to take in the card, and the game behind the button.
 *
 * The button is a link to the game and works as one, in a new tab or with no
 * script.
 */
export default function Hoops() {
  const card = useRef<HTMLElement>(null);
  const { open, enter, leave } = useRoom(NAME, "hoops", card);

  return (
    <>
      <article
        ref={card}
        {...thing("hoops")}
        className={`${craft.card} ${craft.hoops}`}
        style={open ? undefined : { viewTransitionName: NAME }}
      >
        <Image
          src="/media/craft/hoops.webp"
          alt=""
          width={1318}
          height={1017}
          unoptimized
          placeholder="blur"
          blurDataURL={SOFT.hoops}
          preload
          className={craft.picture}
        />
        <Court on={!open} />
        <h2 className={craft.title}>HOOPS</h2>
        <p className={craft.line}>A 3v3 basketball game</p>
        <span className={`${look.glass} ${craft.live}`}>
          <span className={craft.dot} />
          LIVE
        </span>
        <a
          href={HOOPS}
          className={`${look.glass} ${craft.pill} ${craft.play}`}
          data-press=""
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            enter();
          }}
        >
          <GameIcon className={craft.pillIcon} />
          Play Now
        </a>
      </article>
      {open && <Room name={NAME} onClose={leave} />}
    </>
  );
}
