/* The glyphs of the Craft frame that public/icons does not have, drawn at the
   size the frame draws them. Decorative: the control around each has the name. */

const base = { fill: "none", "aria-hidden": true, focusable: false } as const;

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
