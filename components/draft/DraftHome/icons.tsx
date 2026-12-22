/* The glyphs this frame uses that the site does not already ship in
   public/icons. Drawn at the size the frame draws them, so one unit is one
   design pixel. All decorative: the control around each one carries the name. */

type IconProps = { className?: string };

const base = {
  fill: "none",
  "aria-hidden": true,
  focusable: false,
} as const;

export function BriefcaseIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className} viewBox="0 0 16 16">
      <path
        d="M5.55 4V3.1c0-.95.55-1.45 1.45-1.45h2.1c.9 0 1.45.5 1.45 1.45V4"
        stroke="currentColor"
        strokeWidth="1"
      />
      <path
        d="M4.1 3.6h7.9c1.7 0 2.8 1.15 2.8 2.75 0 .85-.1 1.2-.5 1.45-1.35.85-2.7 1.4-4.1 1.7-.25.05-.35.15-.4.35-.15.7-.75 1.1-1.75 1.1s-1.6-.4-1.75-1.1c-.05-.2-.15-.3-.4-.35-1.4-.3-2.75-.85-4.1-1.7-.4-.25-.5-.6-.5-1.45C1.3 4.75 2.4 3.6 4.1 3.6Zm3.1 4.85v1.5h1.65v-1.5H7.2Z"
        fill="currentColor"
        fillRule="evenodd"
      />
      <path
        d="M2.15 9.4c1.2.7 2.2 1 3.15 1.25.2.05.3.15.4.35.4.85 1.2 1.3 2.35 1.3s1.95-.45 2.35-1.3c.1-.2.2-.3.4-.35.95-.25 1.95-.55 3.15-1.25.3-.15.5 0 .47.35l-.12 1.9c-.1 1.85-1.05 3.1-2.9 3.1H4.7c-1.85 0-2.8-1.25-2.9-3.1l-.12-1.9c-.03-.35.17-.5.47-.35Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function CraftIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className} viewBox="0 0 16 16">
      <path
        d="M4.9 4.1 4.35 7c-.65 3.3.2 5.35 3.15 6.2l1 .3c.3.1.3.3 0 .4l-1.4.35c-1.75.4-2.85-.1-3.45-1.8L1.6 8.2C1 6.4 1.5 5.2 3.2 4.3l1.3-.6c.35-.15.5 0 .4.4Z"
        fill="currentColor"
      />
      <path
        d="M8.75 1.75 12.5 2.6c1.75.4 2.5 1.6 2.1 3.35l-1.15 4.9c-.4 1.75-1.55 2.45-3.3 2.05l-2.9-.7c-1.7-.4-2.45-1.6-2.05-3.3l1.1-4.95c.4-1.75 1.7-2.6 2.45-2.2Zm-.3 3.85 3.3.85M7.8 8.2l2.05.5"
        fill="currentColor"
      />
      <path
        d="m8.45 5.6 3.2.85M7.8 8.2l2.05.5"
        stroke="var(--ground)"
        strokeWidth="0.95"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Points down when the card is shut. Turned over by the card when it is open. */
export function DrawerIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className} viewBox="0 0 20 20">
      <path
        d="M7.3 1.55h5.4c4.1 0 5.75 1.65 5.75 5.75v5.4c0 4.1-1.65 5.75-5.75 5.75H7.3c-4.1 0-5.75-1.65-5.75-5.75V7.3c0-4.1 1.65-5.75 5.75-5.75ZM1.8 13.35h16.4M7.8 7.45 10 9.65l2.2-2.2"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ArrowIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className} viewBox="0 0 14 8">
      <path
        d="M.65 4h12.6M10 .85 13.25 4 10 7.15"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function GoogleIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className} viewBox="0 0 48 48">
      <path
        fill="#FFC107"
        d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"
      />
      <path
        fill="#FF3D00"
        d="m6.306 14.691 6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"
      />
    </svg>
  );
}
