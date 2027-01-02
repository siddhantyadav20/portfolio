"use client";

import Image from "next/image";
import { useRef } from "react";
import { thing } from "@/components/chat/visit";
import look from "@/components/site/look.module.css";
import { HOOPS } from "@/components/site/sections";
import craft from "../Craft.module.css";
import Piece from "../Piece";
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
      <Piece
        name="Hoops"
        line="Three on three in a browser tab. The ball is worked out 120 times a second."
        action={
          <a
            href={HOOPS}
            className={`${look.glass} ${craft.go}`}
            data-press=""
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              enter();
            }}
          >
            Play the game
          </a>
        }
      >
        <article
          ref={card}
          {...thing("hoops")}
          className={`${craft.card} ${craft.hoops}`}
          style={open ? undefined : { viewTransitionName: NAME }}
        >
          <Image
            src="/media/craft/hoops.webp"
            alt=""
            width={2110}
            height={1628}
            unoptimized
            placeholder="blur"
            blurDataURL={SOFT.hoops}
            preload
            className={craft.picture}
          />
          <Court on={!open} />
        </article>
      </Piece>
      {open && <Room name={NAME} onClose={leave} />}
    </>
  );
}
