export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
/** Without Supabase keys the site runs on a local database filled with sample prices. */
export const isDemo = !SUPABASE_URL || !SUPABASE_KEY;
/** Cloudflare Turnstile. Without it no CAPTCHA runs, so set it before turning CAPTCHA on in Supabase. */
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
/** The admin signs in beside the anonymous account, so the two never replace each other. */
export const ADMIN_COOKIE = "bazar-admin";
export const VOLUNTEER_COOKIE = "bazar-volunteer";
export const DISTRICT_COOKIE = "bazar_district";
/** A random number for one browser, so a visitor is counted once. It says nothing about who that is. */
export const VISITOR_COOKIE = "bazar_visitor";
