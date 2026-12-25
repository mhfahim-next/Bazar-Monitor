"use client";

import { ArrowLeftIcon, CheckIcon, CircleCheckIcon } from "lucide-react";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { saveSheetAction, sheetAction } from "@/app/volunteer/actions";
import { ErrorNote } from "@/components/captcha-box";
import { CategoryFilter } from "@/components/category-filter";
import { ProductIcon } from "@/components/product-icon";
import { SearchBox, matchProducts } from "@/components/search-box";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { addDays, num, parseNumber, relativeDay } from "@/lib/format";
import { type Entries, type Entry, amountOf, amountsOf, goodsOf, hintFor, savedEntries } from "@/lib/sheet";
import type { Overview, Product, Sheet as SheetData, SheetRow, VolunteerMarket } from "@/lib/types";
import { cn } from "@/lib/utils";
import { type Lists, OFFLINE } from "./panel";

// What is typed but not sent yet stays on the phone: the internet in a market comes and goes.
const draftKey = (market: number, day: string) => `bazar-sheet:${market}:${day}`;
const readDraft = (key: string): Entries => { try { return JSON.parse(localStorage.getItem(key) ?? "{}") ?? {}; } catch { return {}; } };
const keepDraft = (key: string, draft: Entries) => {
  try { if (Object.keys(draft).length) localStorage.setItem(key, JSON.stringify(draft)); else localStorage.removeItem(key); } catch { /* storage full or off */ }
};
const EMPTY: Entry = { total: "" };
const BAD_TOTAL = "দাম সংখ্যায় লিখুন।";

export function Sheet({ products, districts, prices, today, market, onBack, onLost }: Lists & { market: VolunteerMarket; onBack: () => void; onLost: () => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  const day = picked ?? today;
  const key = draftKey(market.id, day);
  const [sheet, setSheet] = useState<SheetData | null>(null);
  /** What differs from what is saved, with the market and day it belongs to. */
  const [{ entries: draft, of }, setDraft] = useState<{ entries: Entries; of: string }>({ entries: {}, of: "" });
  const [refused, setRefused] = useState<Record<string, string>>({});
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("all");
  /** Looking only at what is filled in. Kept as it was on opening, so a row does not vanish while its price is being changed. */
  const [review, setReview] = useState<string[] | null>(null);
  const form = useRef<HTMLFormElement>(null), top = useRef<HTMLDivElement>(null);

  const load = useCallback(async (wanted: () => boolean = () => true) => {
    setSheet(null); setError("");
    const res = await sheetAction(market.id, day).catch(() => ({ error: OFFLINE, signedOut: undefined, data: undefined }));
    if (!wanted()) return;
    if (res.signedOut) return onLost();
    if (!res.data) return setError(res.error ?? OFFLINE);
    setDraft({ entries: readDraft(key), of: key }); setSheet(res.data);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onLost is new on every render of the panel, and does the same
  }, [market.id, day, key]);
  useEffect(() => {
    let live = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- another day's prices must not stay on the screen
    load(() => live);
    return () => { live = false; };
  }, [load]);

  useEffect(() => { if (of) keepDraft(of, draft); }, [of, draft]);

  const saved = useMemo(() => (sheet ? savedEntries(products, sheet) : {}), [products, sheet]);
  // The same function until something is saved: with every product on the page, typing must redraw only its own row.
  const change = useCallback((p: Product, next: Partial<Entry>) => {
    setDraft(({ entries, of }) => {
      const old = saved[p.id], entry = { ...(entries[p.id] ?? old ?? EMPTY), ...next }, all = { ...entries };
      const same = parseNumber(entry.total) === parseNumber(old?.total ?? "") && amountOf(p, entry.amount).key === amountOf(p, old?.amount).key;
      if (same || (!entry.total.trim() && !old && !entry.amount)) delete all[p.id]; else all[p.id] = entry;
      return { entries: all, of };
    });
    setDone(""); setError("");
    setRefused((all) => (all[p.id] ? Object.fromEntries(Object.entries(all).filter(([id]) => id !== p.id)) : all));
  }, [saved]);

  const waiting = products.filter((p) => draft[p.id] && (draft[p.id].total.trim() || saved[p.id]));
  const filled = products.filter((p) => (draft[p.id] ?? saved[p.id])?.total.trim());
  const everything = useMemo(() => (sheet ? goodsOf(products, sheet) : []), [products, sheet]);
  const matches = review ? products.filter((p) => review.includes(p.id)) : matchProducts(products, query, cat);
  const parts = !review && cat === "all" && !query.trim() ? everything : matches.length ? [{ title: "", goods: matches }] : [];
  const look = (next: { query?: string; cat?: string; review?: string[] | null }) => {
    setQuery(next.query ?? ""); setCat(next.cat ?? "all"); setReview(next.review ?? null);
    // From far down, another choice starts at its own first row.
    if (top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView();
  };
  /** Shows the whole list again at the first price that needs another look. */
  const showProblems = (problems: Record<string, string>) => {
    setRefused(problems); look({});
    requestAnimationFrame(() => form.current?.querySelector<HTMLInputElement>("li input[aria-invalid=true]")?.focus());
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!waiting.length) return setError(Object.keys(saved).length ? "নতুন কিছু লেখেননি। যা লিখেছেন সব জমা আছে।" : "অন্তত একটা দাম লিখুন।");
    const bad = waiting.filter((p) => draft[p.id].total.trim() && !(parseNumber(draft[p.id].total) > 0));
    if (bad.length) {
      showProblems(Object.fromEntries(bad.map((p) => [p.id, BAD_TOTAL])));
      return setError(`${bad.map((p) => p.name_bn).join(", ")}: ${BAD_TOTAL}`);
    }
    const rows = waiting.map((p): SheetRow => {
      const { unit, quantity } = amountOf(p, draft[p.id].amount);
      return { product: p.id, unit, quantity, total: draft[p.id].total.trim() ? parseNumber(draft[p.id].total) : null };
    });
    setBusy(true); setError(""); setDone("");
    const res = await saveSheetAction(market.id, day, rows).catch(() => ({ error: `${OFFLINE} লেখা দামগুলো ফোনে রাখা আছে।`, signedOut: undefined, data: undefined }));
    setBusy(false);
    if (res.signedOut) return onLost();
    if (!res.data) return setError(res.error ?? OFFLINE);
    const left = Object.fromEntries(Object.entries(draft).filter(([id]) => res.data.refused[id]));
    setDraft({ entries: left, of: key }); setSheet(res.data.sheet);
    const names = products.filter((p) => res.data.refused[p.id]).map((p) => p.name_bn);
    if (names.length) showProblems(res.data.refused); else setRefused({});
    if (names.length) setError(`জমা হয়নি: ${names.join(", ")}। কারণ পণ্যের নিচে লেখা আছে।`);
    const kept = rows.filter((r) => !res.data.refused[r.product]), sent = kept.filter((r) => r.total !== null).length;
    setDone(sent ? `${num(sent)}টি দাম জমা হয়েছে। ধন্যবাদ!` : kept.length ? `${num(kept.length)}টি দাম মুছে দেওয়া হয়েছে।` : "");
  };

  return (
    <form ref={form} onSubmit={send} noValidate className="flex flex-1 flex-col">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-16 max-w-2xl items-center gap-2 px-2 sm:px-4">
          <Button type="button" variant="ghost" size="icon" aria-label="বাজারের তালিকায় ফিরুন" onClick={onBack}><ArrowLeftIcon className="size-5" aria-hidden /></Button>
          <h1 className="min-w-0 flex-1 truncate text-lg leading-tight font-bold">{market.name}<span className="block text-sm font-normal text-muted-foreground">{districts.find((d) => d.id === market.district_id)?.name_bn}</span></h1>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-2xl flex-1 content-start gap-4 px-4 pt-4 pb-8">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="কোন দিনের দাম">
          <ToggleGroup variant="outline" aria-label="দিন" value={[day]} onValueChange={(v: string[]) => { if (v[0]) { setPicked(v[0] === today ? null : v[0]); setDone(""); setRefused({}); } }}>
            <ToggleGroupItem value={today}>আজ</ToggleGroupItem>
            <ToggleGroupItem value={addDays(today, -1)}>গতকাল</ToggleGroupItem>
          </ToggleGroup>
          <Input type="date" aria-label="অন্য তারিখ" className="h-11 w-auto" value={day} min={addDays(today, -7)} max={today}
            onChange={(e) => { const v = e.target.value; if (v >= addDays(today, -7) && v <= today) { setPicked(v === today ? null : v); setDone(""); setRefused({}); } }} />
        </div>
        <p className="text-muted-foreground">সব পণ্য এখানেই আছে। যেগুলোর দাম জানেন শুধু সেগুলো লিখুন।</p>

        {!sheet ? (error
          ? <><ErrorNote>{error}</ErrorNote><Button type="button" variant="outline" onClick={() => load()}>আবার চেষ্টা করুন</Button></>
          : <div role="status" aria-label="আনা হচ্ছে" className="grid gap-2">{Array.from({ length: 7 }, (_, i) => <Skeleton key={i} className="h-19 rounded-2xl" />)}</div>
        ) : (
          <div ref={top} className="grid min-w-0 gap-4">
            <div className="sticky top-0 z-10 -mx-4 grid gap-1.5 border-b bg-background/95 px-4 py-2 backdrop-blur">
              <div className="flex items-center gap-2">
                <div className="min-w-0 flex-1"><SearchBox value={query} onChange={(q) => look({ query: q })} /></div>
                {(filled.length > 0 || review) && (
                  <Button type="button" variant={review ? "default" : "outline"} aria-pressed={!!review} onClick={() => look({ review: review ? null : filled.map((p) => p.id) })}>লেখা {num(filled.length)}টি</Button>
                )}
              </div>
              <div className="min-w-0"><CategoryFilter products={products} value={review ? "" : cat} onChange={(c) => look({ cat: c })} /></div>
            </div>
            {!parts.length && <p className="rounded-2xl border bg-card px-6 py-10 text-center shadow-xs">এই নামে কোনো পণ্য পাওয়া গেল না।</p>}
            {parts.map(({ title, goods }) => (
              <section key={title} aria-label={title || undefined}>
                {title && <h2 className="mb-2 px-1 text-lg font-bold">{title} <span className="text-base font-normal text-muted-foreground">({num(goods.length)})</span></h2>}
                <ul className="divide-y rounded-2xl border bg-card shadow-xs">
                  {goods.map((p) => (
                    <Row key={p.id} product={p} entry={draft[p.id] ?? saved[p.id] ?? EMPTY} saved={!!saved[p.id] && !draft[p.id]} problem={refused[p.id]}
                      sheet={sheet} prices={prices} today={today} onChange={change} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </main>

      {sheet && (
        <div className="sticky bottom-0 z-20 border-t bg-card pb-[env(safe-area-inset-bottom)]">
          <div className="mx-auto grid max-w-2xl gap-2 px-4 py-3">
            <p role="status" className="flex items-center gap-2.5 rounded-xl bg-secondary px-4 py-3 font-bold text-secondary-foreground empty:hidden">
              {done && <><CircleCheckIcon className="size-5 shrink-0" aria-hidden />{done}</>}
            </p>
            <ErrorNote>{error}</ErrorNote>
            <Button type="submit" size="lg" disabled={busy}>{busy ? "জমা হচ্ছে…" : waiting.length ? `${num(waiting.length)}টি দাম জমা দিন` : "দাম জমা দিন"}</Button>
          </div>
        </div>
      )}
    </form>
  );
}

const Row = memo(function Row({ product: p, entry, saved, problem, sheet, prices, today, onChange }: {
  product: Product; entry: Entry; saved: boolean; problem?: string; sheet: SheetData; prices: Overview[]; today: string; onChange: (p: Product, next: Partial<Entry>) => void;
}) {
  const amount = amountOf(p, entry.amount), hint = hintFor(p, amount, sheet, prices);
  const paid = parseNumber(entry.total);
  const odd = !problem && !saved && hint && paid > 0 && (paid > hint.price * 2 || paid < hint.price / 2);
  const note = `note-${p.id}`;
  return (
    <li className="grid grid-cols-[3rem_minmax(0,1fr)_7rem] items-center gap-x-3 gap-y-2 p-3 sm:grid-cols-[3rem_minmax(0,1fr)_9rem]">
      <ProductIcon id={p.picture} category={p.category_id} className="size-12" />
      <div className="min-w-0">
        <p className="leading-tight font-semibold">{p.name_bn}{saved && <CheckIcon className="ml-1.5 inline size-4.5 text-primary" aria-label="জমা আছে" />}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
          <select aria-label={`${p.name_bn}: কতটুকুর দাম`} value={amount.key} onChange={(e) => onChange(p, { amount: e.target.value })}
            className="h-8 rounded-full border bg-background px-2 text-sm text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/40">
            {amountsOf(p).map((a) => <option key={a.key} value={a.key}>{a.label}</option>)}
          </select>
          {hint && <span title={hint.day && relativeDay(hint.day, today)}>{hint.text}</span>}
        </div>
      </div>
      <div className="relative">
        <span aria-hidden className="absolute top-1/2 left-3 -translate-y-1/2 text-lg font-bold text-muted-foreground">৳</span>
        <Input inputMode="decimal" autoComplete="off" enterKeyHint="next" aria-label={`${p.name_bn}: দাম`} aria-describedby={note} aria-invalid={!!problem || undefined}
          className={cn("scroll-mt-36 scroll-mb-48 pl-8 text-right text-xl font-bold", saved && "border-primary bg-secondary")} value={entry.total} onChange={(e) => onChange(p, { total: e.target.value })}
          onKeyDown={(e) => {
            // Enter goes to the next price. Only the button at the bottom sends them.
            if (e.key !== "Enter") return;
            e.preventDefault();
            const all = [...e.currentTarget.form!.querySelectorAll<HTMLInputElement>("li input")];
            all[all.indexOf(e.currentTarget) + 1]?.focus();
          }} />
      </div>
      <p id={note} aria-live="polite" className={cn("col-span-full rounded-lg px-3 py-1.5 text-sm font-medium empty:hidden", problem ? "bg-rise-soft text-rise" : "bg-muted")}>
        {problem ?? (odd ? `${hint.text}। এত তফাত, দামটা ঠিক আছে তো?` : "")}
      </p>
    </li>
  );
});
