"use client";

import { useEffect, useRef, useState } from "react";
import { thread } from "@/components/draft/DraftHome/thread";
import { intro } from "@/content/site";
import { copyToClipboard } from "@/lib/clipboard";
import { useMail } from "@/components/site/Mail";

/** Under an answer that ends in "send me an email": the two ways to. */
export function MailRow({ className, button }: { className: string; button: string }) {
  const mail = useMail();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    if (!(await copyToClipboard(intro.email))) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };
  return (
    <span className={className}>
      <button {...mail.button} className={button}>{mail.label}</button>
      <button type="button" onClick={copy}>{copied ? "Copied" : "Copy address"}</button>
    </span>
  );
}

/** Thinking, as a small piece of the footer's thread being worked at. */
export function Untangling({ className }: { className: string }) {
  const path = useRef<SVGPathElement>(null);
  useEffect(() => {
    let frame = 0;
    const from = performance.now();
    const draw = (now: number) => {
      const t = (now - from) / 1000;
      path.current?.setAttribute("d", thread(0.62 + 0.3 * Math.cos(t * 2.6), t * 1.3, 90));
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <svg className={className} viewBox="180 -10 1016 280" aria-hidden="true">
      <path ref={path} d={thread(0.9, 0, 90)} />
    </svg>
  );
}
