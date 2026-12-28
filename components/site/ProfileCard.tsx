"use client";

import Image from "next/image";
import { useId } from "react";
import LogoMark from "@/components/brand/LogoMark";
import { linkedin } from "@/content/site";
import { DrawerIcon, GoogleIcon } from "./icons";
import { useMail } from "./Mail";
import look from "./look.module.css";
import styles from "./SiteHeader.module.css";

const MADE = [
  { name: "Suturo", kind: "Web app", note: "172 DAU, 1.1k Signups" },
  { name: "Found", kind: "Web app", note: "172 DAU, 1.1k Signups" },
  { name: "Hoops 3v3", kind: "Web app", note: "To be released", soon: true },
];

/** Who he is, opening into what he has made and how to reach him. */
export default function ProfileCard({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  const panel = useId();
  const mail = useMail();

  return (
    <section className={`${look.glass} ${styles.profile}`} data-open={open || undefined}>
      <button
        type="button"
        className={styles.profileHead}
        aria-expanded={open}
        aria-controls={panel}
        onClick={onToggle}
      >
        <span className={styles.avatar}>
          <LogoMark className={styles.mark} data-draft-mark="" />
        </span>
        <span className={styles.who}>
          <span className={styles.name}>Siddhant Yadav</span>
          <span className={styles.role}>Design Engineer</span>
        </span>
        <DrawerIcon className={styles.drawer} />
      </button>

      <div className={styles.fold} id={panel} inert={!open}>
        <div className={styles.foldInner}>
          <div className={styles.dash} />
          <h2 className={styles.label}>Outside work, I have created</h2>
          <ul className={styles.made}>
            {MADE.map((item) => (
              <li key={item.name} className={styles.madeRow}>
                <Image
                  src="/media/draft-home/hoops.png"
                  alt=""
                  width={43}
                  height={43}
                  unoptimized
                  className={`${styles.madeIcon} squircle`}
                />
                <span className={styles.madeText}>
                  <span className={styles.madeName}>{item.name}</span>
                  <span className={styles.madeNote} data-soon={item.soon}>
                    {item.note}
                  </span>
                </span>
                <span className={styles.madeKind}>{item.kind}</span>
              </li>
            ))}
          </ul>
          <div className={styles.dash} />
          <h2 className={styles.label}>Drop a message</h2>
          <div className={styles.contacts}>
            <button {...mail.button} className={styles.contact} aria-label={mail.label}>
              <GoogleIcon className={styles.contactIcon} />
            </button>
            <a
              className={styles.contact}
              href={linkedin.href}
              target="_blank"
              rel="noreferrer"
              aria-label="LinkedIn"
            >
              <span
                className={`inkIcon ${styles.contactIcon} ${styles.linkedin}`}
                style={{ ["--icon" as string]: "url(/icons/linkedin.svg)" }}
              />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
