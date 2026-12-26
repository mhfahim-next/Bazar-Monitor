import { type NextFetchEvent, type NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE, SUPABASE_KEY, SUPABASE_URL, isDemo } from "@/lib/config";
import { SITE_CLOSED, VOLUNTEER_HOST, originOf, wayFor } from "@/lib/hosts";
import { siteGate } from "@/lib/site-gate";

const siteClosed = siteGate(async () => {
  // While developing, the site on this computer does not close along with the published one.
  if (isDemo || process.env.NODE_ENV === "development") return null;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/site_open`, {
    method: "POST", headers: { apikey: SUPABASE_KEY, "content-type": "application/json" }, body: "{}",
    cache: "no-store", signal: AbortSignal.timeout(1500),
  });
  // 404: 20261226000003_site_open.sql has not run yet.
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`site_open: ${res.status}`);
  const [row] = (await res.json()) as { is_open: boolean }[];
  return row ? !row.is_open : null;
}, SITE_CLOSED);

/** Sends each address to its own part of the site. It only decides what is shown: the database decides who may do what. */
export async function proxy(request: NextRequest, event: NextFetchEvent) {
  const { pathname, search } = request.nextUrl;
  const ask = {
    host: request.headers.get("host") ?? "", path: pathname, method: request.method,
    // Only the cookie's name, so this hides the site but guards nothing. All that is behind it is public anyway.
    admin: request.cookies.getAll().some(({ name }) => name === ADMIN_COOKIE || name.startsWith(`${ADMIN_COOKIE}.`)),
  };
  let way = wayFor(ask, { volunteerHost: VOLUNTEER_HOST, closed: true });
  // Only these depend on whether the site is open, so nothing else asks.
  if ((pathname === "/closed" || (way.to === "rewrite" && way.path === "/closed")) && !(await siteClosed((work) => event.waitUntil(work))))
    way = wayFor(ask, { volunteerHost: VOLUNTEER_HOST, closed: false });
  if (way.to === "nothing") return new NextResponse(null, { status: 404 });
  if (way.to === "volunteers") return NextResponse.redirect(`${originOf(VOLUNTEER_HOST)}/`);
  if (way.to === "page") return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = way.path;
  if (way.to === "rewrite") return NextResponse.rewrite(url);
  // Written with the address that was asked for, not the one the server knows itself by.
  return NextResponse.redirect(`${originOf(request.headers.get("host") ?? url.host)}${way.path}${pathname === "/volunteer" ? search : ""}`);
}

export const config = { matcher: ["/((?!_next/).*)"] };
