"use client";

import { createBrowserClient } from "@supabase/ssr";
import { solveCaptcha } from "./captcha";
import { SUPABASE_KEY, SUPABASE_URL } from "./config";

// Accounts with an email and a password: the admin's and the volunteers'. Each kind has its own cookie, so signing in
// leaves this device's anonymous account and its prices alone.
const client = (cookie: string) => createBrowserClient(SUPABASE_URL, SUPABASE_KEY, { isSingleton: false, cookieOptions: { name: cookie } });

type Ask = { box: HTMLElement; onAsk: () => void };
const NOT_HUMAN = "আপনি মানুষ কি না যাচাই করা যায়নি। আবার চেষ্টা করুন। বিজ্ঞাপন ব্লকার চালু থাকলে এই সাইটে বন্ধ রাখুন।";
const LATER = "একটু পরে আবার চেষ্টা করুন।";

const PROBLEMS: Record<string, string> = {
  invalid_credentials: "ইমেইল বা পাসওয়ার্ড মেলেনি।",
  user_already_exists: "এই ইমেইলে অ্যাকাউন্ট আগেই আছে। “লগইন” বেছে নিন।",
  email_exists: "এই ইমেইলে অ্যাকাউন্ট আগেই আছে। “লগইন” বেছে নিন।",
  weak_password: "পাসওয়ার্ডটা সহজ হয়ে গেছে। আরেকটু বড় আর কঠিন একটা দিন।",
  email_address_invalid: "ইমেইলটা ঠিকমতো লিখুন।",
  over_request_rate_limit: `অনেকবার চেষ্টা হয়েছে। ${LATER}`,
  captcha_failed: NOT_HUMAN,
};

/** Runs the CAPTCHA and then `work`. The answer is what went wrong, or empty. */
async function attempt({ box, onAsk }: Ask, unconfirmed: string, work: (captchaToken?: string) => Promise<{ code?: string } | null>) {
  let token: string | undefined;
  try { token = await solveCaptcha(box, onAsk); } catch { return NOT_HUMAN; }
  try {
    const error = await work(token);
    if (!error) return "";
    if (error.code === "email_not_confirmed") return unconfirmed;
    if (!PROBLEMS[error.code ?? ""]) console.warn("account:", error.code);
    return PROBLEMS[error.code ?? ""] ?? `কাজটা হয়নি। ${LATER}`;
  } catch { return "ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।"; }
}

export const signIn = (cookie: string, email: string, password: string, ask: Ask, unconfirmed: string) =>
  attempt(ask, unconfirmed, async (captchaToken) =>
    (await client(cookie).auth.signInWithPassword({ email, password, options: { captchaToken } })).error);

/** Makes an account and signs it in. That needs "Confirm email" to be off in Supabase: otherwise the answer is `unconfirmed`. */
export const signUp = (cookie: string, email: string, password: string, ask: Ask, unconfirmed: string) =>
  attempt(ask, unconfirmed, async (captchaToken) => {
    const { data, error } = await client(cookie).auth.signUp({ email, password, options: { captchaToken } });
    return error ?? (data.session ? null : { code: "email_not_confirmed" });
  });

/** For an account that is signed in. The answer is what went wrong, or empty. */
export async function changePassword(cookie: string, password: string) {
  try {
    const { error } = await client(cookie).auth.updateUser({ password });
    return !error ? "" : error.code === "same_password" ? "আগেরটার চেয়ে আলাদা একটা পাসওয়ার্ড দিন।" : PROBLEMS[error.code ?? ""] ?? `কাজটা হয়নি। ${LATER}`;
  } catch { return "ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।"; }
}

export const signOut = (cookie: string) => client(cookie).auth.signOut({ scope: "local" });
