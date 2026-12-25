"use client";

import { useState } from "react";
import { requestProductAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSubmit } from "@/lib/use-submit";
import { CaptchaBox, ErrorNote } from "./captcha-box";

/** Not a <form>, because it sits inside the price form. */
export function RequestProduct({ suggestion }: { suggestion: string }) {
  const [typed, setTyped] = useState<string | null>(null);
  const [sent, setSent] = useState("");
  const { box, error, setError, asked, pending, run } = useSubmit();
  const name = typed ?? suggestion;
  const send = () => {
    const n = name.trim();
    if (n.length < 2) return setError("পণ্যের নাম লিখুন।");
    run(() => requestProductAction(n), () => { setSent(n); setTyped(""); });
  };
  return (
    <section className="grid gap-3 rounded-2xl bg-card shadow-xs border p-4">
      <div>
        <h2 className="text-lg font-semibold">পণ্যটা তালিকায় নেই?</h2>
        <p className="text-muted-foreground">নাম লিখে পাঠান, দেখে যোগ করা হবে।</p>
      </div>
      <div className="flex gap-2">
        <Input aria-label="পণ্যের নাম" maxLength={60} value={name} onChange={(e) => { setTyped(e.target.value); setSent(""); }}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); send(); } }} placeholder="যেমন কচুর ফুল" />
        <Button type="button" variant="secondary" className="h-12" disabled={pending} onClick={send}>{pending ? "পাঠানো হচ্ছে…" : "পাঠান"}</Button>
      </div>
      <CaptchaBox box={box} asked={asked} />
      <ErrorNote>{error}</ErrorNote>
      {sent && <p className="font-medium text-primary" role="status">“{sent}” পাঠানো হয়েছে। ধন্যবাদ।</p>}
    </section>
  );
}
