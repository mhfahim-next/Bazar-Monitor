"use client";

import { TURNSTILE_SITE_KEY } from "./config";

type Turnstile = {
  render(el: HTMLElement, options: Record<string, unknown>): string | undefined;
  remove(id: string): void;
};
declare global { interface Window { turnstile?: Turnstile } }

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let loading: Promise<Turnstile> | null = null;

function load() {
  return (loading ??= new Promise<Turnstile>((resolve, reject) => {
    if (window.turnstile) return resolve(window.turnstile);
    const s = document.createElement("script");
    const fail = () => {
      loading = null; // so the next press can try again
      s.remove();
      reject(new Error("CAPTCHA_FAILED"));
    };
    const slow = setTimeout(fail, 20000);
    s.src = SCRIPT;
    s.onload = () => { clearTimeout(slow); if (window.turnstile) resolve(window.turnstile); else fail(); };
    s.onerror = () => { clearTimeout(slow); fail(); };
    document.head.append(s);
  }));
}

/** Runs Cloudflare Turnstile inside `box` and returns its token. Most people see nothing at all. */
export async function solveCaptcha(box: HTMLElement, onAsk: () => void): Promise<string | undefined> {
  if (!TURNSTILE_SITE_KEY) return undefined;
  const turnstile = await load();
  let id: string | undefined;
  try {
    return await new Promise<string>((resolve, reject) => {
      // The code says why, e.g. 110200 is a domain missing from the widget, 300xxx/600xxx a suspected bot.
      const fail = (code?: string) => {
        console.warn("Turnstile failed:", code ?? "unknown");
        reject(new Error("CAPTCHA_FAILED"));
        return true;
      };
      id = turnstile.render(box, {
        sitekey: TURNSTILE_SITE_KEY,
        appearance: "interaction-only",
        size: "flexible",
        theme: document.documentElement.classList.contains("dark") ? "dark" : "light",
        retry: "never",
        callback: resolve,
        "error-callback": fail,
        // No timeout-callback: someone slow to tick the box simply gets a fresh one.
        "unsupported-callback": () => fail("unsupported browser"),
        "before-interactive-callback": () => { onAsk(); box.scrollIntoView({ block: "center" }); },
      });
    });
  } finally {
    if (id) turnstile.remove(id);
  }
}
