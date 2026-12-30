import type { ReactNode } from "react";
import styles from "./Craft.module.css";

/**
 * A piece on Craft: the thing, and under it what it is called, the one fact
 * about how it is made, and the way into the whole of it if there is more.
 * Nothing is written on the thing itself.
 */
export default function Piece({
  name,
  line,
  action,
  half,
  children,
}: {
  name: string;
  line: string;
  action?: ReactNode;
  half?: boolean;
  children: ReactNode;
}) {
  return (
    <section className={styles.piece} data-half={half || undefined}>
      {children}
      <div className={styles.caption}>
        <div>
          <h2 className={styles.name}>{name}</h2>
          <p className={styles.made}>{line}</p>
        </div>
        {action}
      </div>
    </section>
  );
}
