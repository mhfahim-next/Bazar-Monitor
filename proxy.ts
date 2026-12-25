import { type NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE } from "@/lib/config";
import { SITE_CLOSED, VOLUNTEER_HOST, originOf, wayFor } from "@/lib/hosts";

/** Sends each address to its own part of the site. It only decides what is shown: the database decides who may do what. */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const way = wayFor({
    host: request.headers.get("host") ?? "", path: pathname, method: request.method,
    // Only the cookie's name, so this hides the site but guards nothing. All that is behind it is public anyway.
    admin: request.cookies.getAll().some(({ name }) => name === ADMIN_COOKIE || name.startsWith(`${ADMIN_COOKIE}.`)),
  }, { volunteerHost: VOLUNTEER_HOST, closed: SITE_CLOSED });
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
