"use client";

import { useRef, useState } from "react";
import { CaptchaBox, ErrorNote } from "@/components/captcha-box";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { adminSignIn } from "@/lib/admin-session";

export function SignIn({ onDone }: { onDone: () => Promise<boolean> }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [asked, setAsked] = useState(false);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError("");
    const problem = await adminSignIn(email.trim(), password, box.current!, () => setAsked(true));
    setAsked(false);
    if (problem) setError(problem);
    else if (!(await onDone())) setError("এই অ্যাকাউন্টটা অ্যাডমিন নয়। docs/guide.bn.md-র “অ্যাডমিন” অংশের SQL লাইনটা চালান।");
    setBusy(false);
  };
  return (
    <form onSubmit={submit} className="grid gap-4 rounded-2xl bg-card shadow-xs border p-5">
      <label className="grid gap-1.5 font-semibold">ইমেইল<Input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label className="grid gap-1.5 font-semibold">পাসওয়ার্ড<Input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      <CaptchaBox box={box} asked={asked} />
      <ErrorNote>{error}</ErrorNote>
      <Button type="submit" size="lg" disabled={busy}>{busy ? "ঢোকা হচ্ছে…" : "ঢুকুন"}</Button>
    </form>
  );
}
