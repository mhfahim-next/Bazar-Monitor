"use client";

import { useState } from "react";
import { deleteOfficialAction, saveOfficialAction } from "@/app/admin/actions";
import { ErrorNote } from "@/components/captcha-box";
import { ProductIcon } from "@/components/product-icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addDays, dayLabel, parseNumber, taka } from "@/lib/format";
import type { OfficialPrice, Product } from "@/lib/types";

// What the TCB list usually carries. Any other product can be picked from the menu.
const USUAL = ["mota-chal", "miniket", "atta", "moyda", "soyabin-tel", "palm-tel", "moshur-dal", "mug-dal", "chola", "alu", "peyaj", "peyaj-amdani", "roshun", "ada", "shukna-morich", "holud", "jira", "rui", "ilish", "goru", "khashi", "broiler", "deshi-murgi", "chini", "lobon", "dim"];

export function Official({ products, saved, today }: { products: Product[]; saved: OfficialPrice[]; today: string }) {
  const [day, setDay] = useState(today);
  const [all, setAll] = useState(saved);
  const [extra, setExtra] = useState<string[]>([]);
  const [error, setError] = useState("");
  const ids = new Set([...USUAL, ...all.map((o) => o.product_id), ...extra]);
  const rows = products.filter((p) => ids.has(p.id));

  return (
    <div className="grid gap-4">
      <p className="text-muted-foreground">
        TCB রোজ ঢাকার খুচরা দরের একটা PDF দেয়।{" "}
        <a href="https://tcb.gov.bd/pages/daily-rmps" target="_blank" rel="noreferrer" className="font-medium text-primary underline underline-offset-4">TCB-র পাতা খুলুন</a>,
        তারপর যেগুলো দেখাতে চান সেগুলোর কম আর বেশি দাম এখানে লিখুন। সব না দিলেও চলবে।
      </p>
      <label className="flex flex-wrap items-center gap-3 font-semibold">তালিকার তারিখ
        <Input type="date" className="w-auto" value={day} min={addDays(today, -365)} max={today} onChange={(e) => e.target.value && setDay(e.target.value)} />
      </label>
      <ErrorNote>{error}</ErrorNote>
      <ul className="grid gap-2">
        {rows.map((p) => (
          <Row key={`${p.id} ${day}`} product={p} day={day} onError={setError}
            last={all.find((o) => o.product_id === p.id && o.unit_bn === p.unit_bn)}
            onSaved={(o) => setAll((old) => [...old.filter((x) => !(x.product_id === o.product_id && x.unit_bn === o.unit_bn && x.on_date <= o.on_date)), o])}
            onDeleted={(o) => setAll((old) => old.filter((x) => x !== o))} />
        ))}
      </ul>
      <label className="grid gap-1.5 font-semibold">আরেকটা পণ্য
        <select className="h-12 rounded-xl border border-input bg-card px-3 font-normal" value="" onChange={(e) => setExtra((old) => [...old, e.target.value])}>
          <option value="">বেছে নিন</option>
          {products.filter((p) => !ids.has(p.id)).map((p) => <option key={p.id} value={p.id}>{p.name_bn}</option>)}
        </select>
      </label>
    </div>
  );
}

function Row({ product: p, day, last, onSaved, onDeleted, onError }: {
  product: Product; day: string; last?: OfficialPrice;
  onSaved: (o: OfficialPrice) => void; onDeleted: (o: OfficialPrice) => void; onError: (e: string) => void;
}) {
  const [low, setLow] = useState("");
  const [high, setHigh] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async (work: () => Promise<{ error?: string }>, done: () => void) => {
    setBusy(true);
    const res = await work().catch(() => ({ error: "ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।" }));
    setBusy(false);
    onError(res.error ? `${p.name_bn}: ${res.error}` : "");
    if (!res.error) done();
  };
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const o = { product_id: p.id, unit_bn: p.unit_bn, on_date: day, low: parseNumber(low), high: parseNumber(high || low) };
    send(() => saveOfficialAction(o), () => { onSaved(o); setLow(""); setHigh(""); });
  };
  return (
    <li>
      <form onSubmit={save} className="flex flex-wrap items-center gap-3 rounded-2xl bg-card shadow-xs border p-2.5">
        <ProductIcon id={p.picture} category={p.category_id} className="size-11" />
        <div className="min-w-40 flex-1">
          <p className="font-semibold">{p.name_bn} <span className="text-sm font-normal text-muted-foreground">প্রতি {p.unit_bn}</span></p>
          {last && (
            <p className="text-sm text-muted-foreground">
              {taka(last.low)} থেকে {taka(last.high)}, {dayLabel(last.on_date)}{" "}
              <button type="button" className="text-destructive underline underline-offset-4" onClick={() => send(() => deleteOfficialAction(last), () => onDeleted(last))}>মুছুন</button>
            </p>
          )}
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <Input inputMode="decimal" className="h-10 flex-1 sm:w-20 sm:flex-none" placeholder="কম" aria-label={`${p.name_bn}, কম দাম`} value={low} onChange={(e) => setLow(e.target.value)} />
          <Input inputMode="decimal" className="h-10 flex-1 sm:w-20 sm:flex-none" placeholder="বেশি" aria-label={`${p.name_bn}, বেশি দাম`} value={high} onChange={(e) => setHigh(e.target.value)} />
          <Button size="sm" type="submit" disabled={busy || !low.trim()}>রাখুন</Button>
        </div>
      </form>
    </li>
  );
}
