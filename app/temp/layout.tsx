import type { Metadata } from "next";
import { BOOT_SCRIPT } from "@/components/draft/DraftHome/arrival";
import Reading from "@/components/chat/Reading";
import { MailProvider } from "@/components/site/Mail";
import SiteHeader from "@/components/site/SiteHeader";
import Detour from "./Detour";

/** The new site, being tested. Unlisted, and search engines are told so. */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/**
 * What every page of the new site shares: the header, and the one letter that
 * can be written from anywhere on it.
 *
 * The opening is decided here, before paint and above anything it would have to
 * cover, because a script inside a page does not run when that page is reached
 * from another. It only ever says yes to the homepage.
 *
 * The rule is about the lock an open window puts on the page. Hiding <html>'s
 * overflow is enough to hold it still. Hiding <body>'s as well makes a scroller
 * of it, and nothing on it stays pinned to the screen.
 */
export default function NewSite({ children }: LayoutProps<"/temp">) {
  return (
    <div>
      <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
      <style>{`html[data-modal-open] body{overflow:visible!important}`}</style>
      <MailProvider>
        <SiteHeader />
        {children}
      </MailProvider>
      <Reading />
      <Detour />
    </div>
  );
}
