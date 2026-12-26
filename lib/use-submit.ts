"use client";

import { useRef, useState, useTransition } from "react";
import { ensureSession } from "./session";

/**
 * Sends something as this device: signs it in first (with the CAPTCHA, once per device), then runs the action.
 * Put `box` on an empty element where Cloudflare may show its tick box; `asked` says it is waiting for that tick.
 */
export function useSubmit() {
  const box = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");
  const [asked, setAsked] = useState(false);
  const [pending, start] = useTransition();
  const run = <R extends { error?: string }>(action: () => Promise<R>, done: (res: R) => void) => {
    setError("");
    start(async () => {
      try {
        await ensureSession(box.current!, () => setAsked(true));
        const res = await action();
        if (res.error) setError(res.error); else done(res);
      } catch (e) {
        setError((e as Error).message === "CAPTCHA_FAILED"
          ? "আপনি মানুষ কি না যাচাই করা যায়নি। আবার চেষ্টা করুন। বিজ্ঞাপন ব্লকার চালু থাকলে এই সাইটে বন্ধ রাখুন।"
          : "কাজটা হয়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।");
      } finally {
        setAsked(false);
      }
    });
  };
  return { box, error, setError, asked, pending, run };
}
