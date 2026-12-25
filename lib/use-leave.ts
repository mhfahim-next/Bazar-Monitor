"use client";

import { useLayoutEffect } from "react";

/**
 * Next.js keeps the last few pages alive after you leave them, with everything as it was. That is right for a half
 * filled in form, but not for a window that was open or a "sent" note: `reset` runs when the page is left.
 */
export function useLeave(reset: () => void) {
  // Only on leaving, so what it does with the state of that moment does not matter.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => reset, []);
}
