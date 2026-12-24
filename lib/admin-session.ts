"use client";

import { createBrowserClient } from "@supabase/ssr";
import { solveCaptcha } from "./captcha";
import { ADMIN_COOKIE, SUPABASE_KEY, SUPABASE_URL } from "./config";

// A separate cookie, so signing in here leaves this device's anonymous account and its prices alone.
const client = () => createBrowserClient(SUPABASE_URL, SUPABASE_KEY, { isSingleton: false, cookieOptions: { name: ADMIN_COOKIE } });

export async function adminSignIn(email: string, password: string, box: HTMLElement, onAsk: () => void): Promise<string> {
  try {
    const captchaToken = await solveCaptcha(box, onAsk);
    const { error } = await client().auth.signInWithPassword({ email, password, options: { captchaToken } });
    if (!error) return "";
    if (error.code === "invalid_credentials") return "ইমেইল বা পাসওয়ার্ড মেলেনি।";
    if (error.code === "email_not_confirmed") return "ইমেইলটা নিশ্চিত করা নেই। Supabase-এ ইউজার বানানোর সময় Auto Confirm User-এ টিক দিন।";
    if (error.code !== "captcha_failed") { console.warn("admin sign-in:", error.code); return "ঢোকা যায়নি। একটু পরে আবার চেষ্টা করুন।"; }
  } catch { /* the CAPTCHA itself failed */ }
  return "আপনি মানুষ কি না যাচাই করা যায়নি। আবার চেষ্টা করুন।";
}

export const adminSignOut = () => client().auth.signOut({ scope: "local" });
