import { cookies } from "next/headers";
import { ADMIN_COOKIE, VISITOR_COOKIE, isDemo } from "@/lib/config";
import { recordVisit, visitorId } from "@/lib/db";
import { isBot, pagePath, readOrigin, sourceOf } from "@/lib/visit-info";

const production = process.env.NODE_ENV === "production";

/** Counts one opened page: which page, from which site, on what kind of device and from roughly where. Never the address itself. */
export async function POST(request: Request) {
  const nothing = new Response(null, { status: 204 });
  // While developing against the real database, your own visits stay out of the numbers.
  if (!production && !isDemo) return nothing;
  const h = request.headers, jar = await cookies();
  if ((h.get("sec-fetch-site") ?? "same-origin") !== "same-origin" || isBot(h.get("user-agent") ?? "")) return nothing;
  // Nor does the admin count as a visitor.
  if (jar.getAll().some(({ name }) => name.startsWith(ADMIN_COOKIE))) return nothing;
  const body = await request.json().catch(() => null);
  const path = pagePath(body?.path);
  if (!path) return nothing;
  const known = await visitorId();
  const visitor = known ?? crypto.randomUUID();
  try {
    await recordVisit(visitor, path, sourceOf(body.from, h.get("host")), readOrigin(h));
  } catch (e) {
    console.error("A visit was not counted:", (e as Error).message);
    return nothing;
  }
  if (!known) jar.set(VISITOR_COOKIE, visitor, { httpOnly: true, sameSite: "lax", secure: production, maxAge: 31536000, path: "/" });
  return nothing;
}
