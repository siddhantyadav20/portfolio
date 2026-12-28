"use client";

import { useCallback, useState } from "react";
import { copyToClipboard } from "@/lib/clipboard";

/** Copying a study's address, and what came of it. `where` is read at the click. */
export function useShare(where: () => string) {
  const [copied, setCopied] = useState(false);
  /* The URL the copy failed on, so the fallback can show it. A string rather
     than a flag because there is nothing to read at render time: the address
     bar is rewritten by `useStudyUrl` when the modal opens, and on the server
     there is no address bar at all. */
  const [failed, setFailed] = useState<string | null>(null);

  const share = useCallback(async () => {
    const url = where();

    if (!(await copyToClipboard(url))) {
      /* Both routes refused. The previous version swallowed this and left the
         button doing nothing at all, which is indistinguishable from a broken
         button. Say so, and hand over the URL so there is still a way to take
         it. */
      setFailed(url);
      window.setTimeout(() => setFailed(null), 8000);
      return;
    }

    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }, [where]);

  return { copied, failed, share };
}
