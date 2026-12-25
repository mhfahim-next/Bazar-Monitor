"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { usePlace } from "@/lib/place";

// Pages whose prices depend on the chosen district.
const PLACED = /^\/(?:$|\?|list(?:$|\?)|add(?:$|\?)|product\/)/;
/** A pointer that only passes over a link does not count. */
const DWELL = 60;

type Props = Omit<React.ComponentProps<typeof Link>, "href" | "prefetch"> & {
  href: string;
  /** Get the page ready as soon as the link is on the screen. For the few pages nearly everyone opens next. */
  eager?: boolean;
};

/**
 * A link that gets the whole page ready before it is pressed: when a pointer rests on it, or a finger touches it.
 * It names the chosen district, because the browser keeps opened pages for a few minutes under their address,
 * and one without a district would still show the old one's prices after a change.
 */
export function QuickLink({ href, eager, ...props }: Props) {
  const place = usePlace();
  const [wanted, setWanted] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const at = place && PLACED.test(href) && !/[?&]district=/.test(href) ? `${href}${href.includes("?") ? "&" : "?"}district=${place}` : href;
  // Undefined until the page is running in the browser. Before that the district, and so the address, is not known.
  const early = eager && place !== undefined && !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  return (
    <Link {...props} href={at} prefetch={wanted || early ? true : "auto"}
      onMouseEnter={() => { timer.current = setTimeout(() => setWanted(true), DWELL); }}
      onMouseLeave={() => clearTimeout(timer.current)}
      onTouchStart={() => setWanted(true)} onFocus={() => setWanted(true)} />
  );
}
