"use client";

import { solveCaptcha } from "./captcha";
import { SUPABASE_KEY, SUPABASE_URL, isDemo } from "./config";

// Loaded only when someone sends something: it is a quarter of all the script a page would need.
const load = () => import("@supabase/ssr");
/** Fetches it a little earlier, once it is clear that a price is coming. */
export const warmSession = () => { if (!isDemo) load().catch(() => {}); };

/**
 * Gives this device an anonymous Supabase account the first time someone submits a price.
 * This runs in the browser on purpose: Supabase limits sign-ups per IP address, and from the
 * server every visitor would share one. The CAPTCHA runs only here, so once per device.
 */
export async function ensureSession(captchaBox: HTMLElement, onAsk: () => void) {
  if (isDemo) return;
  const supabase = (await load()).createBrowserClient(SUPABASE_URL, SUPABASE_KEY);
  const { data } = await supabase.auth.getSession();
  if (data.session) return;
  const captchaToken = await solveCaptcha(captchaBox, onAsk);
  const { error } = await supabase.auth.signInAnonymously({ options: { captchaToken } });
  if (error?.code === "captcha_failed") {
    // Cloudflare let the visitor through but Supabase refused the token: check the provider and secret key there.
    console.warn("Supabase refused the CAPTCHA:", error.message);
    throw new Error("CAPTCHA_FAILED");
  }
  if (error) throw error;
}
