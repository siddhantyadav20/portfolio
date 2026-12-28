"use client";

import { createContext, use, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import Compose from "@/components/home/Compose";
import { intro } from "@/content/site";

type Desk = {
  /** The popover's own id, for `aria-controls`. */
  id: string;
  /** Which control it is hanging off, while it is open. */
  from: string | null;
  /** Which control the last letter went from, for as long as it says "Sent!". */
  sent: string | null;
  toggle: (anchor: string) => void;
};

const MailDesk = createContext<Desk | null>(null);

/**
 * The homepage's compose window, once for the whole page.
 *
 * Several things here offer an email. They share one window, so a letter begun
 * from the header is still there when it is opened from the footer.
 */
export function MailProvider({ children }: { children: ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState("");
  const [sent, setSent] = useState<{ anchor: string; reply: string } | null>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const desk = useMemo<Desk>(
    () => ({
      id,
      from: open ? anchor : null,
      sent: sent?.anchor ?? null,
      toggle: (next) => {
        setOpen(!(open && next === anchor));
        setAnchor(next);
      },
    }),
    [id, open, anchor, sent],
  );

  return (
    <MailDesk value={desk}>
      {children}
      <Compose
        id={id}
        anchorId={anchor}
        open={open}
        onClose={() => setOpen(false)}
        onSent={(reply) => {
          setSent({ anchor, reply });
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => setSent(null), 2500);
        }}
      />
      <p className="srOnly" aria-live="polite">
        {sent ? `Sent. Siddhant will reply to ${sent.reply}` : ""}
      </p>
    </MailDesk>
  );
}

/** What a button needs to open the compose window, and what it should say. */
export function useMail() {
  const desk = use(MailDesk);
  if (!desk) throw new Error("useMail needs a MailProvider above it");
  const id = useId();
  const open = desk.from === id;
  return {
    label: desk.sent === id ? intro.compose.sent : intro.compose.cta,
    button: {
      id,
      type: "button" as const,
      onClick: () => desk.toggle(id),
      "aria-haspopup": "dialog" as const,
      "aria-expanded": open,
      "aria-controls": open ? desk.id : undefined,
    },
  };
}
