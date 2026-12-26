"use client";

import { useId, useRef, useState } from "react";
import { type Answer, joinAction, passwordDoneAction } from "@/app/volunteer/actions";
import { CaptchaBox, ErrorNote } from "@/components/captcha-box";
import { DistrictCombobox } from "@/components/district-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { changePassword, signIn, signUp } from "@/lib/account";
import { VOLUNTEER_COOKIE } from "@/lib/config";
import type { District, Volunteer } from "@/lib/types";
import { OFFLINE } from "./panel";

type OnAnswer = (res: Answer<Volunteer | null>) => boolean;
const UNCONFIRMED = "অ্যাকাউন্ট হয়েছে, কিন্তু ইমেইল নিশ্চিত করা বাকি। ইমেইলে আসা লিংকে চেপে তারপর লগইন করুন। ইমেইল না এলে যিনি লিংক দিয়েছেন তাঁকে জানান।";
const FIELD = "grid gap-1.5 font-semibold";
const CARD = "grid gap-4 rounded-2xl border bg-card p-5 shadow-xs";

/** Who the volunteer is. Asked together with a new account, or by itself when that was cut off halfway. */
function usePerson(districts: District[]) {
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [district, setDistrict] = useState("");
  const problem = () => name.trim().length < 2 ? "আপনার নাম লিখুন।" : contact.trim().length < 5 ? "ফোন নম্বর বা Facebook প্রোফাইলের লিংক দিন।" : !district ? "জেলা বেছে নিন।" : "";
  const send = () => joinAction({ name, contact, district }).catch(() => ({ error: OFFLINE }));
  const fields = (
    <>
      <label className={FIELD}>আপনার নাম<Input autoComplete="name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label className={FIELD}>ফোন নম্বর বা Facebook লিংক<Input autoComplete="tel" maxLength={120} value={contact} onChange={(e) => setContact(e.target.value)} />
        <span className="text-sm font-normal text-muted-foreground">শুধু সাইটের পরিচালক দেখবেন, দরকারে যোগাযোগের জন্য।</span></label>
      <div className={FIELD}><label htmlFor="join-district">কোন জেলায় থাকেন?</label><DistrictCombobox id="join-district" districts={districts} value={district || null} onChange={setDistrict} className="h-12 w-full" /></div>
    </>
  );
  return { fields, problem, send };
}

export function Join({ districts, onAnswer }: { districts: District[]; onAnswer: OnAnswer }) {
  const person = usePerson(districts);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = person.problem();
    if (problem) return setError(problem);
    setBusy(true); setError("");
    const res = await person.send();
    if (!onAnswer(res)) setError(res.error ?? "");
    setBusy(false);
  };
  return (
    <>
      <div><h1 className="text-2xl font-bold">আপনার পরিচয় দিন</h1><p className="text-muted-foreground">একবারই লাগবে।</p></div>
      <form onSubmit={submit} noValidate className={CARD}>
        {person.fields}
        <ErrorNote>{error}</ErrorNote>
        <Button type="submit" size="lg" disabled={busy}>{busy ? "পাঠানো হচ্ছে…" : "পাঠান"}</Button>
      </form>
    </>
  );
}

function PasswordField({ label, hint, isNew, value, onChange }: { label: string; hint: string; isNew: boolean; value: string; onChange: (v: string) => void }) {
  const [show, setShow] = useState(false);
  const id = useId();
  return (
    <div className={FIELD}>
      <label htmlFor={id}>{label}</label>
      <div className="relative">
        <Input id={id} type={show ? "text" : "password"} autoComplete={isNew ? "new-password" : "current-password"} className="pr-20" value={value} onChange={(e) => onChange(e.target.value)} />
        <Button type="button" variant="ghost" size="sm" className="absolute top-1.5 right-1.5" aria-pressed={show} onClick={() => setShow(!show)}>{show ? "লুকান" : "দেখুন"}</Button>
      </div>
      <span className="text-sm font-normal text-muted-foreground">{hint}</span>
    </div>
  );
}

/** After signing in with a password the admin gave. */
export function NewPassword({ onAnswer }: { onAnswer: OnAnswer }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setError("পাসওয়ার্ড অন্তত ৮ অক্ষরের দিন।");
    setBusy(true);
    const wrong = await changePassword(VOLUNTEER_COOKIE, password);
    if (wrong) setError(wrong);
    else {
      const res = await passwordDoneAction().catch(() => ({ error: OFFLINE }));
      if (!onAnswer(res)) setError(res.error ?? "");
    }
    setBusy(false);
  };
  return (
    <>
      <div><h1 className="text-2xl font-bold">নিজের পাসওয়ার্ড দিন</h1><p className="text-muted-foreground">আপনি একটা সাময়িক পাসওয়ার্ড দিয়ে ঢুকেছেন। এবার নিজের পছন্দের একটা দিন।</p></div>
      <form onSubmit={submit} noValidate className={CARD}>
        <PasswordField label="নতুন পাসওয়ার্ড" isNew value={password} onChange={setPassword} hint="অন্তত ৮ অক্ষর। কোথাও লিখে রাখুন, পরে আবার লাগবে।" />
        <ErrorNote>{error}</ErrorNote>
        <Button type="submit" size="lg" disabled={busy}>{busy ? "একটু অপেক্ষা করুন…" : "ঠিক আছে"}</Button>
      </form>
    </>
  );
}

export function SignIn({ districts, onDone, onAnswer }: { districts: District[]; onDone: () => Promise<boolean>; onAnswer: OnAnswer }) {
  const person = usePerson(districts);
  const [isNew, setIsNew] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [asked, setAsked] = useState(false);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = (isNew && person.problem())
      || (!/^\S+@\S+\.\S+$/.test(email.trim()) ? "ইমেইলটা ঠিকমতো লিখুন।" : !password ? "পাসওয়ার্ড লিখুন।" : isNew && password.length < 8 ? "পাসওয়ার্ড অন্তত ৮ অক্ষরের দিন।" : "");
    if (problem) return setError(problem);
    setBusy(true); setError("");
    const wrong = await (isNew ? signUp : signIn)(VOLUNTEER_COOKIE, email.trim(), password, { box: box.current!, onAsk: () => setAsked(true) }, UNCONFIRMED);
    setAsked(false);
    if (wrong) setError(wrong);
    // When only the name does not get through, the account is there: checking again then asks for the name by itself.
    else if (!isNew || !onAnswer(await person.send())) { if (!(await onDone())) setError(OFFLINE); }
    setBusy(false);
  };

  return (
    <>
      <div className="grid gap-1">
        <h1 className="text-2xl font-bold sm:text-3xl">আপনার বাজারের দাম লিখুন</h1>
        <p className="text-muted-foreground">অ্যাকাউন্ট খুলে নিজের বাজার বেছে নিন, তারপর এক পাতাতেই সব পণ্যের দাম লিখুন।</p>
      </div>
      <form onSubmit={submit} noValidate className={CARD}>
        <ToggleGroup variant="outline" aria-label="নতুন, নাকি আগের অ্যাকাউন্ট" value={[isNew ? "new" : "old"]} onValueChange={(v: string[]) => { if (v[0]) { setIsNew(v[0] === "new"); setError(""); } }}>
          <ToggleGroupItem value="new">নতুন অ্যাকাউন্ট</ToggleGroupItem>
          <ToggleGroupItem value="old">লগইন</ToggleGroupItem>
        </ToggleGroup>
        {isNew && person.fields}
        <label className={FIELD}>ইমেইল<Input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <PasswordField label="পাসওয়ার্ড" isNew={isNew} value={password} onChange={setPassword}
          hint={isNew ? "অন্তত ৮ অক্ষর। কোথাও লিখে রাখুন, পরে আবার লাগবে।" : "ভুলে গেলে যিনি লিংক দিয়েছেন তাঁকে জানান। তিনি নতুন একটা পাসওয়ার্ড দেবেন।"} />
        <CaptchaBox box={box} asked={asked} />
        <ErrorNote>{error}</ErrorNote>
        <Button type="submit" size="lg" disabled={busy}>{asked ? "টিকের অপেক্ষায়…" : busy ? "একটু অপেক্ষা করুন…" : isNew ? "অ্যাকাউন্ট খুলুন" : "লগইন"}</Button>
      </form>
    </>
  );
}
