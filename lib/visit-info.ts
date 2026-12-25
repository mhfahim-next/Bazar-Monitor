// Turns the headers of a request into the few rough facts that are kept about a visit.

export type Origin = {
  device: "mobile" | "tablet" | "desktop"; browser: string; os: string;
  country: string | null; region: string | null; city: string | null;
};

const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|whatsapp\/|curl|wget|python|monitor/i;
export const isBot = (ua: string) => !ua || BOT.test(ua);

// In this order, because most browsers also name the ones they are made from.
const BROWSERS: [RegExp, string][] = [
  [/FBAN|FBAV|FB_IAB/, "Facebook অ্যাপ"], [/Instagram/, "Instagram অ্যাপ"], [/SamsungBrowser/, "Samsung Internet"], [/Edg/, "Edge"],
  [/OPR|Opera/, "Opera"], [/UCBrowser/, "UC Browser"], [/Firefox|FxiOS/, "Firefox"], [/Chrome|CriOS/, "Chrome"], [/Safari/, "Safari"],
];
const SYSTEMS: [RegExp, string][] = [
  [/iPhone|iPad|iPod/, "iOS"], [/Android/, "Android"], [/Windows/, "Windows"], [/Mac OS X|Macintosh/, "macOS"], [/CrOS/, "ChromeOS"], [/Linux/, "Linux"],
];
const first = (list: [RegExp, string][], ua: string) => list.find(([re]) => re.test(ua))?.[1] ?? "অন্যান্য";

/** The place comes from Vercel, which guesses it from the internet address. It is empty anywhere else. */
export function readOrigin(headers: Headers): Origin {
  const ua = headers.get("user-agent") ?? "";
  const geo = (name: string) => {
    const value = headers.get(`x-vercel-ip-${name}`);
    if (!value) return null;
    try { return decodeURIComponent(value); } catch { return value; }
  };
  return {
    device: /iPad|Tablet/i.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua)) ? "tablet" : /Mobi|iPhone|iPod/.test(ua) ? "mobile" : "desktop",
    browser: first(BROWSERS, ua), os: first(SYSTEMS, ua),
    country: geo("country"), region: geo("country-region"), city: geo("city"),
  };
}

const KNOWN: [RegExp, string][] = [
  [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, "facebook.com"], [/(^|\.)google\.[a-z.]+$/, "google.com"], [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube.com"],
  [/(^|\.)(wa\.me|whatsapp\.com)$/, "whatsapp.com"], [/(^|\.)(messenger\.com|m\.me)$/, "messenger.com"], [/(^|\.)(t\.co|x\.com|twitter\.com)$/, "x.com"],
];
/** Only the name of the site that linked here, never the whole address. Null for this site itself. */
export function sourceOf(referrer: unknown, ownHost: string | null): string | null {
  if (typeof referrer !== "string" || !URL.canParse(referrer)) return null;
  const { protocol, host } = new URL(referrer);
  if (!protocol.startsWith("http") || !host || host === ownHost) return null;
  const name = host.toLowerCase().replace(/^www\./, "");
  return KNOWN.find(([re]) => re.test(name))?.[1] ?? name.slice(0, 80);
}

const PAGES = /^\/(list|add|my|about|contact|product\/[a-z0-9-]{1,60})?$/;
/** Null for anything that is not one of the public pages, so nothing made up ends up in the list. */
export const pagePath = (path: unknown) => (typeof path === "string" && PAGES.test(path) ? path : null);
