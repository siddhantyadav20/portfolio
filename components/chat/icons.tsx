/* The chat's own glyphs, drawn at the size the frame draws them. Decorative:
   the control round each has the name. */

const base = { fill: "none", "aria-hidden": true, focusable: false } as const;

export function MicIcon() {
  return (
    <svg {...base} viewBox="0 0 20 20">
      <rect x="6.3" y="1.67" width="7.4" height="11.7" rx="3.7" fill="currentColor" />
      <g strokeWidth="1.25" strokeLinecap="round">
        <path d="M4.02 8.3v1.16a5.98 5.98 0 0 0 11.96 0V8.3M10 15.6v2.1" stroke="currentColor" />
      </g>
      <path d="M8.95 5.75q1.05-.3 2.1 0M9.4 7.4q.6-.12 1.2 0" stroke="var(--field)" strokeWidth="1.05" strokeLinecap="round" />
    </svg>
  );
}

export function SendIcon() {
  return (
    <svg {...base} viewBox="0 0 16 16">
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

/**
 * What hangs off a bubble towards whoever said it. Traced off the frame at
 * twelve times its size: half of it is outside the bubble, the notch is where
 * it meets the bubble's own round corner, and the rest is under the bubble.
 */
export function Tail({ className }: { className?: string }) {
  return (
    <svg {...base} className={className} viewBox="0 0 16 12">
      <path fill="currentColor" d="M8.4.74C6.8 3.4 3.4 6.8.09 7.65 1.9 10 4.1 12 6.8 12c3.6 0 6.1-1.3 7.8-2.8L16 0Z" />
    </svg>
  );
}
