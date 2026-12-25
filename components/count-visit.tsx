"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Tells the site that a page was opened. What is kept is in app/visit/route.ts. */
export function CountVisit() {
  const path = usePathname();
  useEffect(() => {
    const body = JSON.stringify({ path, from: document.referrer });
    // A failure changes nothing for the visitor, so it is not shown.
    fetch("/visit", { method: "POST", body, keepalive: true }).catch(() => {});
  }, [path]);
  return null;
}
