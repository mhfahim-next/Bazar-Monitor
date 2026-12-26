"use client";

import { ChevronRightIcon, CircleCheckIcon, StoreIcon, Trash2Icon } from "lucide-react";
import { useEffect, useState } from "react";
import { marketsAction } from "@/app/actions";
import { type Answer, addMarketAction, dropMarketAction } from "@/app/volunteer/actions";
import { ErrorNote } from "@/components/captcha-box";
import { DistrictCombobox } from "@/components/district-select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { num, relativeDay } from "@/lib/format";
import type { District, Volunteer, VolunteerMarket } from "@/lib/types";
import { Board } from "./board";
import { OFFLINE } from "./panel";

export function Markets({ me, districts, today, onOpen, onAnswer }: {
  me: Volunteer; districts: District[]; today: string; onOpen: (id: number) => void; onAnswer: (res: Answer<Volunteer | null>) => boolean;
}) {
  const [district, setDistrict] = useState(me.district_id);
  const [name, setName] = useState("");
  const [known, setKnown] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState<VolunteerMarket | null>(null);
  const placeOf = (id: string) => districts.find((d) => d.id === id)?.name_bn;

  // Offering known names keeps one market from being written five ways.
  useEffect(() => {
    let live = true;
    marketsAction(district).then((m) => live && setKnown(m), () => {});
    return () => { live = false; };
  }, [district]);

  const run = async (work: Promise<Answer<Volunteer | null>>) => {
    setBusy(true); setError("");
    const res = await work.catch(() => ({ error: OFFLINE }));
    const ok = onAnswer(res);
    if (!ok) setError(res.error ?? "");
    setBusy(false);
    return ok;
  };
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return setError("বাজারের নাম লিখুন।");
    if (await run(addMarketAction(district, name))) setName("");
  };

  return (
    <>
      <section className="grid gap-3">
        <h1 className="text-2xl font-bold">{me.markets.length ? "কোন বাজারের দাম লিখবেন?" : "আগে একটা বাজার নিন"}</h1>
        {!me.markets.length && <p className="text-muted-foreground">যে বাজারে আপনি নিয়মিত যান, সেটার নাম নিচে লিখুন।</p>}
        <ul className="grid gap-2.5">
          {me.markets.map((m) => (
            <li key={m.id} className="flex items-center rounded-2xl border bg-card pr-1.5 shadow-xs">
              <button type="button" onClick={() => onOpen(m.id)} className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl p-4 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary text-primary">{m.today ? <CircleCheckIcon className="size-6" aria-hidden /> : <StoreIcon className="size-6" aria-hidden />}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg leading-tight font-semibold wrap-anywhere">{m.name}</span>
                  <span className="block text-sm text-muted-foreground">
                    {placeOf(m.district_id)} · {m.today ? `আজ ${num(m.today)}টি দাম দিয়েছেন` : m.last_on ? `শেষ দাম ${relativeDay(m.last_on, today)}` : "এখনো দাম দেননি"}
                    {m.others > 0 && ` · সঙ্গে আরও ${num(m.others)} জন`}
                  </span>
                </span>
                <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              </button>
              <Button variant="ghost" size="icon" aria-label={`${m.name} বাদ দিন`} onClick={() => setAsking(m)}><Trash2Icon className="size-4.5 text-muted-foreground" aria-hidden /></Button>
            </li>
          ))}
        </ul>
      </section>

      {me.markets.length > 0 && <Board me={me} districts={districts} />}

      <form onSubmit={add} noValidate className="grid gap-4 rounded-2xl border bg-card p-5 shadow-xs">
        <h2 className="text-lg font-bold">{me.markets.length ? "আরেকটা বাজার নিন" : "বাজার নিন"}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5 font-semibold"><label htmlFor="market-district">জেলা</label><DistrictCombobox id="market-district" districts={districts} value={district} onChange={setDistrict} className="h-12 w-full" /></div>
          <label className="grid gap-1.5 font-semibold">বাজারের নাম<Input list="known-markets" autoComplete="off" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder="যেমন মহাখালী কাঁচাবাজার" /></label>
          <datalist id="known-markets">{known.map((m) => <option key={m} value={m} />)}</datalist>
        </div>
        <ErrorNote>{error}</ErrorNote>
        <Button type="submit" variant={me.markets.length ? "secondary" : "default"} size="lg" disabled={busy}>{busy ? "একটু অপেক্ষা করুন…" : "বাজারটা নিন"}</Button>
      </form>

      <section className="rounded-2xl border bg-card p-5 shadow-xs">
        <h2 className="mb-2 text-lg font-bold">দাম লেখার নিয়ম</h2>
        <ul className="grid list-disc gap-1.5 pl-5 text-muted-foreground marker:text-primary">
          <li>সেদিন ওই বাজারে খুচরা যে দামে বিক্রি হচ্ছে, সেটাই লিখুন। পাইকারি বা সুপারশপের দাম নয়।</li>
          <li>দোকানি যা চান সেটা নয়, দরদামের পর যে দামে মানুষ কিনছেন সেটা লিখুন।</li>
          <li>দুই-তিনটা দোকানে দাম আলাদা হলে মাঝামাঝি দামটা দিন, মাঝারি মানের জিনিসের।</li>
          <li>কেজি, পিস, হালি না লিটার, সেটা মিলিয়ে নিন।</li>
          <li>যেটা দেখেননি, সেটার ঘর খালি রাখুন। আন্দাজে লিখবেন না। দিনে ১০-১৫টা দামই যথেষ্ট।</li>
          <li>ভুল হলে একই পাতায় দাম বদলে আবার জমা দিন।</li>
          <li>দাম, তারিখ আর বাজারের নাম সবাই দেখবে। আপনার নাম বা নম্বর সাইটে দেখানো হবে না।</li>
        </ul>
      </section>

      <AlertDialog open={!!asking} onOpenChange={(open: boolean) => !open && setAsking(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-bold">{asking?.name} বাদ দেবেন?</AlertDialogTitle>
            <AlertDialogDescription className="text-base">আপনার তালিকা থেকে যাবে। আগে দেওয়া দামগুলো থাকবে।</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>থাক</AlertDialogCancel>
            <AlertDialogAction onClick={() => { const id = asking!.id; setAsking(null); run(dropMarketAction(id)); }}>বাদ দিন</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
