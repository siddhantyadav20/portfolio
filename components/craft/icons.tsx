/* The glyphs of the Craft frame that public/icons does not have, drawn at the
   size the frame draws them. Decorative: the control around each has the name. */

const base = { fill: "none", "aria-hidden": true, focusable: false } as const;

export function MicIcon({ className }: { className?: string }) {
  return (
    <svg {...base} className={className} viewBox="0 0 20 20">
      <rect x="6.3" y="1.67" width="7.4" height="11.7" rx="3.7" fill="currentColor" />
      <g strokeWidth="1.25" strokeLinecap="round">
        <path d="M4.02 8.3v1.16a5.98 5.98 0 0 0 11.96 0V8.3M10 15.6v2.1" stroke="currentColor" />
        <path d="M9.05 5.75q.95-.3 1.9 0M9.5 7.35h1" stroke="var(--field)" />
      </g>
    </svg>
  );
}

export function SendIcon({ className }: { className?: string }) {
  return (
    <svg {...base} className={className} viewBox="0 0 16 16">
      <path
        d="M3.05 5.6V6c0 1.85 1.35 3 3.25 3h7M9.7 5.6 13.4 9l-3.7 3.35"
        stroke="currentColor"
        strokeWidth="1.05"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** A handheld. The screen and the buttons are holes. */
export function GameIcon({ className }: { className?: string }) {
  return (
    <svg {...base} className={className} viewBox="0 0 20 20">
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M5.83 1.67h8.34a3.33 3.33 0 0 1 3.33 3.33v10a3.33 3.33 0 0 1-3.33 3.33H5.83A3.33 3.33 0 0 1 2.5 15V5a3.33 3.33 0 0 1 3.33-3.33Zm.84 2.5A1.67 1.67 0 0 0 5 5.83v1.67a1.67 1.67 0 0 0 1.67 1.67h6.66A1.67 1.67 0 0 0 15 7.5V5.83a1.67 1.67 0 0 0-1.67-1.66H6.67Zm7.1 7.76a.83.83 0 1 0 0 1.67.83.83 0 0 0 0-1.67Zm-1.66 1.8a.83.83 0 1 0 0 1.67.83.83 0 0 0 0-1.67Zm-5.3-1.44a.62.62 0 0 0-.88.88l.54.54-.54.54a.62.62 0 1 0 .88.88l.54-.54.54.54a.62.62 0 1 0 .88-.88l-.54-.54.54-.54a.62.62 0 1 0-.88-.88l-.54.54-.54-.54Z"
      />
    </svg>
  );
}

/** What hangs off the bubble towards whoever said it. */
export function Tail({ className }: { className?: string }) {
  return (
    <svg {...base} className={className} viewBox="0 0 16 12">
      <path fill="currentColor" d="M8.6 0C8 2.9 4.6 6.6 0 8.1 1.4 10.6 3.7 12 6.3 12c3.2 0 6-1 8-2.7L16 0Z" />
    </svg>
  );
}
