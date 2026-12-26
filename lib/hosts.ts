export const cleanHost = (value = "") => value.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
export const originOf = (host: string) => `${/^(.+\.)?localhost(:\d+)?$/.test(host) ? "http" : "https"}://${host}`;
/** The volunteers' own address, like bazar-dor.vercel.app. Empty while they use /volunteer on the main site. Read on the server only. */
export const VOLUNTEER_HOST = cleanHost(process.env.VOLUNTEER_HOST);
/** The main site's own address, for search engines and shared links. Vercel names the project's domain itself, so a new domain needs no change here. */
export const siteHost = (env: Record<string, string | undefined>) => cleanHost(env.SITE_HOST || env.VERCEL_PROJECT_PRODUCTION_URL) || `localhost:${env.PORT ?? 3000}`;
export const SITE_URL = originOf(siteHost(process.env));
/** While closed, only a signed-in admin sees the main site and everyone else reads that it is coming. This counts until the admin chooses on the dashboard. */
export const SITE_CLOSED = process.env.SITE_CLOSED?.trim().toLowerCase() === "on";

// Pictures and icons that every address needs. The scripts under /_next never come here.
const FILES = /^\/(products\/[^/]+\.svg|logo[\w-]*\.svg|icon[\w-]*\.(png|svg)|apple-icon\.png|favicon\.ico|opengraph-image\.png)$/;

export type Way = { to: "page" } | { to: "rewrite" | "redirect"; path: string } | { to: "volunteers" } | { to: "nothing" };

/** What an address shows: one site, but the volunteers' address holds the volunteers' panel and nothing else. */
export function wayFor({ host, path, method = "GET", admin = false }: { host: string; path: string; method?: string; admin?: boolean },
  { volunteerHost, closed }: { volunteerHost: string; closed: boolean }): Way {
  if (FILES.test(path) || path.startsWith("/__next")) return { to: "page" };
  if (volunteerHost && host.toLowerCase() === volunteerHost) {
    if (path === "/") return { to: "rewrite", path: "/volunteer" };
    if (path === "/manifest.webmanifest") return { to: "rewrite", path: "/volunteer/manifest.webmanifest" };
    if (path === "/volunteer/opengraph-image.png") return { to: "page" };
    return method === "GET" || method === "HEAD" ? { to: "redirect", path: "/" } : { to: "nothing" };
  }
  if (/^\/volunteer(\/|$)/.test(path)) return volunteerHost ? { to: "volunteers" } : { to: "page" };
  if (closed && !admin && !/^\/admin(\/|$)/.test(path) && !/^\/(manifest\.webmanifest|robots\.txt|sitemap\.xml)$/.test(path)) return { to: "rewrite", path: "/closed" };
  return path === "/closed" && !closed ? { to: "redirect", path: "/" } : { to: "page" };
}
