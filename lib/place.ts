"use client";

import { useSyncExternalStore } from "react";
import { DISTRICT_COOKIE } from "./config";

// The district picked last time, on this device. The server reads the same cookie in currentDistrict().
const CHANGED = "bazar-place";

const read = () => document.cookie.match(new RegExp(`(?:^|; )${DISTRICT_COOKIE}=([a-z-]+)`))?.[1] ?? null;
const subscribe = (on: () => void) => {
  window.addEventListener(CHANGED, on);
  return () => window.removeEventListener(CHANGED, on);
};

/** Null when none has been picked, "all" for the whole country, undefined until the page is running in the browser. */
export const usePlace = (): string | null | undefined => useSyncExternalStore<string | null | undefined>(subscribe, read, () => undefined);

export const rememberDistrict = (id: string) => {
  document.cookie = `${DISTRICT_COOKIE}=${id}; path=/; max-age=31536000; samesite=lax`;
  window.dispatchEvent(new Event(CHANGED));
};
