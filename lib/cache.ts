import "server-only";
import { cacheLife } from "next/cache";
import { dhakaToday } from "./format";

// How long answers from the database are kept, in seconds. "stale": the visitor's browser shows a page again without
// asking. It has to be 300 or more, or Next.js leaves the data out of the pages it gets ready ahead of a click.
// "revalidate": the server asks again after this, behind the scenes. "expire": older than this is never shown.

/** Buyers' prices. A new one clears them at once (app/actions.ts), so this is only for what others add meanwhile. */
export const FRESH = { stale: 300, revalidate: 60, expire: 900 };
/** Official prices: collected a few times a day. */
export const GOV = { stale: 300, revalidate: 600, expire: 21600 };
/** Products, kinds and districts: they change only when the admin changes them. */
export const LISTS = { stale: 1800, revalidate: 600, expire: 604800 };

export const TAGS = { prices: "prices", lists: "lists", official: "official" };

/** Today in Dhaka, for pages that are got ready ahead of time. At most five minutes behind after midnight. */
export async function today() {
  "use cache";
  cacheLife({ stale: 300, revalidate: 60, expire: 300 });
  return dhakaToday();
}
