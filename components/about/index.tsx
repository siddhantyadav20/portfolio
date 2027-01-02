import Image from "next/image";
import Link from "next/link";
import { showing } from "@/components/chat/visit";
import Footer from "@/components/draft/DraftHome/Footer";
import Ground from "@/components/draft/DraftHome/Ground";
import Greeting from "@/components/home/AboutModal/Greeting";
import FantasyCard from "@/components/home/FantasyCard";
import MusicPlayer from "@/components/home/MusicPlayer";
import SmoothScroll from "@/components/interaction/SmoothScroll";
import look from "@/components/site/look.module.css";
import { about } from "@/content/site";
import Journey from "./Journey";
import Portrait from "./Portrait";
import { INTRO, OFF, POWERS } from "./story";
import styles from "./About.module.css";

/**
 * About: him, how he got here, how he works and what he does instead.
 *
 * Everywhere else on the site he is a figure. Here he is a photograph first, and
 * then the figure walks through the years in what he wore for them.
 */
export default function About() {
  return (
    <main id="main" className={`${look.tokens} ${styles.page}`}>
      <Ground />
      <SmoothScroll />

      <section className={styles.opening} {...showing("top")}>
        <div className={styles.words}>
          <div className={styles.greeting}>
            <Greeting items={about.greetings} />
          </div>
          <h1 className={styles.name}>{about.name}</h1>
          <p className={styles.say}>
            {about.puns.map((pun, i) => (
              <span key={pun}>
                {i > 0 && <i aria-hidden="true" />}
                {pun}
              </span>
            ))}
          </p>
          {INTRO.map((line) => (
            <p key={line} className={styles.lede}>{line}</p>
          ))}
        </div>
        <Portrait />
      </section>

      <Journey now={new Date().getFullYear()} />

      <section className={styles.block} aria-labelledby="how" {...showing("powers")}>
        <h2 id="how" className={styles.heading}>How I work</h2>
        <ul className={styles.powers}>
          {POWERS.map(({ title, text, proof }) => (
            <li key={title} className={styles.power}>
              <h3 className={styles.title}>{title}</h3>
              <p className={styles.text}>{text}</p>
              <Link href={proof.href} className={styles.proof} data-press="">
                <span className={styles.still}>
                  <Image src={proof.image} alt="" fill sizes="(max-width: 700px) 100vw, 320px" style={{ objectPosition: proof.at }} />
                </span>
                <span className={styles.label}>{proof.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.block} aria-labelledby="off" {...showing("off")}>
        <h2 id="off" className={styles.heading}>{OFF.title}</h2>
        <p className={styles.text}>{OFF.text}</p>
        <div className={styles.life}>
          {OFF.photos.map(({ src, alt, at }) => (
            <span key={src} className={styles.photo}>
              <Image src={src} alt={alt} fill sizes="(max-width: 700px) 50vw, 400px" style={{ objectPosition: at }} />
            </span>
          ))}
          <div className={styles.live}>
            <FantasyCard />
            <MusicPlayer />
          </div>
        </div>
      </section>

      <Footer where="about" />
    </main>
  );
}
