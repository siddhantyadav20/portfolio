"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { did } from "@/components/chat/visit";
import { closeStudio, noStudioServerSide, readStudio, subscribeStudio } from "@/lib/brief";
import { useModalShell } from "@/lib/modalShell";
import styles from "./Small.module.css";

const Studio = dynamic(() => import("@/components/canvas/studio/Studio"), { ssr: false });

/**
 * The Studio, where a scratched brief is sketched, over this page. On the
 * canvas it is the canvas's own; so not while that is open on top of us, which
 * its `?canvas` says.
 */
export default function Desk() {
  const studio = useSyncExternalStore(subscribeStudio, readStudio, noStudioServerSide);
  if (!studio?.open || new URLSearchParams(window.location.search).has("canvas")) return null;
  return createPortal(<Over />, document.body);
}

function Over() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => did("desk-opened"), []);
  useModalShell({
    active: true,
    rootRef: root,
    onClose: closeStudio,
    // Out of the words first, and then off the desk.
    onEscape: () => {
      const el = document.activeElement;
      if (!(el instanceof HTMLInputElement) || !el.value) return false;
      el.blur();
      return true;
    },
  });
  return (
    <div ref={root} className={styles.desk} data-lenis-prevent="">
      <Studio back="Craft page" />
    </div>
  );
}
