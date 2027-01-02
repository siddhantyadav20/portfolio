"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import { did, thing } from "@/components/chat/visit";
import Face, { SHOWN } from "@/components/canvas/widgets/FoundCard/Face";
import look from "@/components/site/look.module.css";
import { found } from "@/content/found";
import { story } from "@/content/found/story";
import { buzz, wakeAudio, warmBuzz } from "@/lib/found/buzz";
import { pending } from "@/lib/pending";
import { prefersQuiet } from "@/lib/sound";
import { useVisible } from "@/lib/visible";
import craft from "../Craft.module.css";
import Piece from "../Piece";
import Room from "../Room";
import { clamp, everyFrame, mix, smooth, Spring } from "../spring";
import { useRoom } from "../useRoom";
import styles from "./Found.module.css";

const NAME = "found-frame";
/** The game, and what starts it: nothing of either until it is wanted. */
const load = () =>
  Promise.all([
    import("@/components/found/FoundPhone"),
    import("@/components/found/FoundPhone/actions"),
    import("@/lib/found/progress"),
  ]);

/** How far the phone is pulled, in the card's design pixels, to have it. */
const PULL = 150;
/** How big it is once it is out, over the 320 it is drawn at. */
const OUT = 0.51;
/** Past here it is coming out whatever you do. */
const HAD = 0.42;

/**
 * Found: an envelope with somebody else's phone going off in it.
 *
 * Pull it out by hand and it is the lock screen from the canvas, with her
 * messages still arriving; pick it up and the game opens over the page. The
 * same phone all the way through.
 */
export default function Found() {
  const card = useRef<HTMLElement>(null);
  const phone = useRef<HTMLDivElement>(null);
  const envelope = useRef<HTMLDivElement>(null);
  const pocket = useRef<HTMLDivElement>(null);
  const { open, enter, leave } = useRoom(NAME, "found", card);
  const visible = useVisible(card, "60px");
  const [out, setOut] = useState(false);
  /** Held rather than suspended: a room with nothing in it yet would be what
      the card is seen turning into. */
  const [Phone, setPhone] = useState<ComponentType | null>(null);
  const [count, setCount] = useState(SHOWN);
  const [buzzing, setBuzzing] = useState(false);
  /** The finger on it: where it went down, and how far out it was then. */
  const hand = useRef<{ y: number; from: number } | null>(null);
  const goal = useRef(0);
  const p = useRef(new Spring(0, 190, 21));
  const moved = useRef(false);

  // Arrived at by its address, or by Forward.
  useEffect(() => {
    if (!open || Phone) return;
    let off = false;
    void load().then(([game]) => {
      if (!off) setPhone(() => game.default);
    });
    return () => {
      off = true;
    };
  }, [open, Phone]);

  /* You have already had it out of the envelope, so it does not go back in: a
     new game starts at the lock screen, and an old one where it was left. */
  const answer = async () => {
    const [game, actions, progress] = await pending(card.current, load());
    if (!progress.readProgress()) actions.start();
    setPhone(() => game.default);
    enter();
  };

  // It goes off every few seconds, silently: the sound waits to be touched.
  useEffect(() => {
    if (!visible || open || prefersQuiet()) return;
    warmBuzz();
    let off = 0;
    const ring = () => {
      setBuzzing(true);
      setCount((n) => n + 1);
      window.clearTimeout(off);
      off = window.setTimeout(() => setBuzzing(false), 560);
    };
    const first = window.setTimeout(ring, 1400);
    const timer = window.setInterval(ring, 5200);
    return () => {
      window.clearTimeout(first);
      window.clearTimeout(off);
      window.clearInterval(timer);
    };
  }, [visible, open]);

  useEffect(() => {
    const box = card.current;
    if (!box || !visible || open) return;
    // Held on to: a last frame can come after the card has gone.
    const [device, back, front] = [phone.current!, envelope.current!, pocket.current!];
    const spring = p.current;
    let drawn = -1;
    const draw = () => {
      if (Math.abs(drawn - spring.at) < 1e-4) return;
      drawn = spring.at;
      const u = box.clientWidth / 279;
      const h = box.clientHeight / u;
      const t = spring.at;
      const in_ = clamp(t / HAD, 0, 1);
      const rest = clamp((t - HAD) / (1 - HAD), -0.2, 1.2);
      const k = smooth(clamp(rest));
      // Straight up out of the pocket, and then towards us.
      const scale = mix(0.3, OUT, k);
      const y = mix(h - 128 - in_ * 116, 30 + 352 * OUT, rest);
      const x = mix(148, 139.5, k);
      device.style.transform = `translate(${x * u}px, ${y * u}px) translate(-50%, -50%) rotate(${mix(8, 0, smooth(clamp(t)))}deg) scale(${scale * u})`;
      device.style.zIndex = rest > 0.02 ? "3" : "1";
      const down = `translateY(${smooth(clamp(rest * 1.15)) * 230 * u}px) rotate(-3deg)`;
      back.style.transform = down;
      front.style.transform = down;
    };
    draw();
    return everyFrame((dt) => {
      spring.to(goal.current, dt);
      draw();
    });
  }, [visible, open]);

  const take = () => {
    goal.current = 1;
    setOut(true);
    did("found-out");
    buzz();
    void load();
  };

  const down = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button) return;
    wakeAudio();
    moved.current = false;
    hand.current = { y: e.clientY, from: p.current.at };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (!out) buzz();
  };
  const move = (e: React.PointerEvent) => {
    if (!hand.current || out) return;
    const u = card.current!.clientWidth / 279;
    const up = (hand.current.y - e.clientY) / u;
    if (Math.abs(up) > 4) moved.current = true;
    goal.current = clamp(hand.current.from + (up / PULL) * HAD * 1.3, -0.05, 0.9);
    if (goal.current > HAD) {
      hand.current = null;
      take();
    }
  };
  const up = () => {
    if (!hand.current) return;
    hand.current = null;
    if (!out) goal.current = 0;
  };

  /** A link to the game's own page, that opens it here instead. */
  const way = {
    onPointerEnter: () => void load(),
    onClick: (e: React.MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      void answer();
    },
  };

  return (
    <>
      <Piece
        half
        name="Found"
        line="A mystery told entirely on somebody else’s phone."
        action={
          <a href={found.href} className={`${look.glass} ${craft.go}`} data-press="" {...way}>
            Play it
          </a>
        }
          >
        <article
          ref={card}
          {...thing("found")}
          className={`${craft.card} ${craft.found}`}
          style={open ? undefined : { viewTransitionName: NAME }}
        >
          <div ref={envelope} className={styles.envelope} aria-hidden="true" />
          <div ref={phone} className={styles.phone} data-out={out || undefined} aria-hidden="true">
            <Face count={count} buzzing={buzzing} sizes="200px" />
          </div>
          <div ref={pocket} className={styles.pocket} aria-hidden="true">
            <span className={styles.front} />
            <span className={styles.label}>
              {story.envelope.label.map((l) => (
                <span key={l}>{l}</span>
              ))}
            </span>
          </div>

          {!out && (
            <button
              type="button"
              className={styles.hands}
              aria-label="Pull the phone out of the envelope"
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              // A press with no pull in it still means "what is in there".
              onClick={() => !moved.current && take()}
            />
          )}
          {!out && <span className={`${craft.hint} ${styles.pull}`} aria-hidden="true">Pull it out</span>}
          {out && (
            <a href={found.href} className={styles.answer} {...way}>
              <span className={craft.hint}>Pick it up</span>
            </a>
          )}
        </article>
      </Piece>
      {open && (
        <Room
          name={NAME}
          label="Found, a mystery"
          out={found.href}
          ground="#0c0a09"
          onClose={leave}
          // In there Escape puts down the app, as it would on her phone.
          onEscape={() => true}
        >
          {Phone && <Phone />}
        </Room>
      )}
    </>
  );
}
