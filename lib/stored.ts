"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { Own } from "./household";
import type { ListItem } from "./shopping-list";

// Lists kept on this device only: favourites and the shopping list. No account, nothing sent anywhere.
const CHANGED = "bazar-stored";
const seen = new Map<string, { raw: string | null; list: unknown[] }>();

function read(key: string): unknown[] {
  let raw: string | null = null;
  try { raw = localStorage.getItem(key); } catch { /* storage switched off */ }
  const old = seen.get(key);
  if (old && old.raw === raw) return old.list;
  let list: unknown = [];
  try { list = JSON.parse(raw ?? "[]"); } catch { /* unreadable: start again */ }
  const entry = { raw, list: Array.isArray(list) ? list : [] };
  seen.set(key, entry);
  return entry.list;
}

const subscribe = (on: () => void) => {
  window.addEventListener("storage", on);
  window.addEventListener(CHANGED, on);
  return () => { window.removeEventListener("storage", on); window.removeEventListener(CHANGED, on); };
};

/** The list is null until the page is running in the browser. */
function useStored<T>(key: string) {
  const list = useSyncExternalStore(subscribe, () => read(key), () => null) as T[] | null;
  const update = useCallback((change: (old: T[]) => T[]) => {
    try { localStorage.setItem(key, JSON.stringify(change(read(key) as T[]))); } catch { /* storage full or off */ }
    window.dispatchEvent(new Event(CHANGED));
  }, [key]);
  return [list, update] as const;
}

export const useFavourites = () => useStored<string>("bazar-favourites");
/** `done`: already bought. */
export type BasketItem = ListItem & { done?: boolean };
export const useBasket = () => useStored<BasketItem>("bazar-list");
/** The badges this person has been told about. */
export const useSeenBadges = () => useStored<string>("bazar-badges");
/** The amounts a person changed on the page of the monthly bill. */
export const useHousehold = () => useStored<Own>("bazar-household");
