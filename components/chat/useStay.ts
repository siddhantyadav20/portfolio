"use client";

import { useEffect, useRef } from "react";
import type { Deed } from "./context";
import { remark, type Remark } from "./talk";
import { did } from "./visit";

/** Long enough in there to have an opinion about it. */
const STAYED = 6_000;

/** Something that opens over the page: that it was, and what is said after. */
export function useStay(open: boolean, what: Remark) {
  const since = useRef(0);
  useEffect(() => {
    if (open) {
      since.current = Date.now();
      did(`${what}-opened` satisfies Deed);
    } else if (since.current) {
      if (Date.now() - since.current > STAYED) remark(what);
      since.current = 0;
    }
  }, [open, what]);
}
