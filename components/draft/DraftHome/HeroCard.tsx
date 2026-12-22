"use client";

import Image from "next/image";
import Link from "next/link";
import HeroMedia from "./HeroMedia";
import { ArrowIcon } from "./icons";
import styles from "./DraftHome.module.css";

const TAGS = ["SaaS", "PropTech", "Product Design", "2023 - Now"];

export default function HeroCard() {
  return (
    <section className={styles.hero} aria-labelledby="draft-winspect">
      <HeroMedia>
        {({ first, third }) => (
          <>
            <div className={styles.scrim} />

            <div className={styles.story}>
              <ul className={styles.tags}>
                {TAGS.map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
              </ul>
              <h2 className={styles.title} id="draft-winspect">
                WINspect
              </h2>
              <p className={styles.blurb}>
                How I launched &amp; maintained a report writing ecosystem
                <br />
                for home inspectors based in US
              </p>
              <div className={styles.actions}>
                <Link href="/work/inspection-photos" className={`${styles.glass} ${styles.read}`}>
                  <span
                    className={`inkIcon ${styles.readIcon}`}
                    style={{ ["--icon" as string]: "url(/icons/chat.svg)" }}
                  />
                  <span className={styles.readName}>Read Case Study</span>
                </Link>
                <span className={styles.stats}>Stats for Nerds</span>
              </div>
            </div>

            {/* A picture of a carousel for now: slides two and three have not
                been drawn, so there is nothing for these to move to. */}
            <div className={styles.reel} aria-hidden="true">
              <div className={styles.thumbs}>
                <div className={`${styles.thumb} squircle`} data-on="">
                  <div className={styles.view}>
                    <canvas ref={first} className={styles.still} />
                  </div>
                </div>
                <div className={`${styles.thumb} ${styles.slate} squircle`}>
                  <div className={styles.view}>
                    <Image
                      src="/media/draft-home/calendar.png"
                      alt=""
                      width={82}
                      height={44}
                      unoptimized
                      className={styles.calendar}
                    />
                    <Image
                      src="/media/draft-home/comms.png"
                      alt=""
                      width={57}
                      height={36}
                      unoptimized
                      className={styles.comms}
                    />
                  </div>
                </div>
                <div className={`${styles.thumb} squircle`}>
                  <div className={styles.view}>
                    <canvas ref={third} className={styles.still} />
                  </div>
                </div>
              </div>
              <div className={styles.pager}>
                <span className={styles.dots}>
                  <i data-on="" />
                  <i />
                  <i />
                </span>
                <span className={`${styles.glass} ${styles.arrows}`}>
                  <ArrowIcon className={`${styles.arrow} ${styles.prev}`} />
                  <ArrowIcon className={styles.arrow} />
                </span>
              </div>
            </div>
          </>
        )}
      </HeroMedia>
    </section>
  );
}
