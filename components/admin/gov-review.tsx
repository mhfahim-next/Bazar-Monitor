"use client";

import { ArrowUpRightIcon, CheckIcon, PencilIcon, Trash2Icon, Undo2Icon } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { govCorrectAction, govDecideAction, govReviewAction } from "@/app/admin/actions";
import { ErrorNote } from "@/components/captcha-box";
import { Panel } from "@/components/panel";
import { ProductIcon } from "@/components/product-icon";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { FIXED, dateLabel, dayLabel, num, parseNumber, takaRange } from "@/lib/format";
import { type GovCase, LIKELY, UNSURE, adviceOf, fixesFor, groupSuspects, keysOf, publishedIn, reasonOf } from "@/lib/gov-review";
import type { District, GovFix, GovSuspect, Product } from "@/lib/types";
import { cn } from "@/lib/utils";
import { AdminHeader, Waiting } from "./parts";
import { useAdmin } from "./admin-context";
import { useData } from "./use-list";

type Lists = { products: Product[]; districts: District[] };
const STATES = [["waiting", "বাকি"], ["wrong", "বাদ দেওয়া"], ["edited", "ঠিক করা"], ["fine", "রাখা"]] as const;
const PERIODS = [[7, "৭ দিন"], [30, "৩০ দিন"], [1100, "সব"]] as const;
const EMPTY: Record<string, string> = { waiting: "রিভিউর জন্য কিছু বাকি নেই।", wrong: "এখনো কোনো দাম বাদ দেননি।", edited: "এখনো কোনো দাম ঠিক করেননি।", fine: "এখনো কোনো দাম রাখেননি।" };
const PAGE = 30;
/** Offered to leave out in one go. */
const SURE = 90;

const BAR = "rounded-xl border bg-card p-1";

export function GovReviews({ source, ...lists }: Lists & { source: string }) {
  const [state, setState] = useState("waiting");
  const [days, setDays] = useState(30);
  return (
    <>
      <AdminHeader title="রিভিউ" action={
        <div className="flex flex-wrap gap-2">
          <ToggleGroup aria-label="কোনগুলো" className={BAR} value={[state]} onValueChange={(v: string[]) => v[0] && setState(v[0])}>
            {STATES.map(([id, name]) => <ToggleGroupItem key={id} value={id} className="max-sm:px-3">{name}</ToggleGroupItem>)}
          </ToggleGroup>
          <ToggleGroup aria-label="কত দিনের" className={BAR} value={[String(days)]} onValueChange={(v: string[]) => v[0] && setDays(Number(v[0]))}>
            {PERIODS.map(([n, name]) => <ToggleGroupItem key={n} value={String(n)}>{name}</ToggleGroupItem>)}
          </ToggleGroup>
        </div>
      }>
        <p>যে সরকারি দামগুলো ভুল লেখা মনে হচ্ছে। সিদ্ধান্ত আপনার।</p>
      </AdminHeader>
      <div className="grid gap-4">
        <Cases key={`${state} ${days}`} state={state} days={days} {...lists} />
        <Panel title="কীভাবে ধরা হয়">
          <ul className="grid list-disc gap-1.5 pl-5 text-muted-foreground marker:text-border">
            <li>প্রতিটা দাম মেলানো হয় ওই জায়গার আগে-পরের কয়েক সপ্তাহের দামের সঙ্গে, আর ওই সপ্তাহে অন্য সব জেলার মাঝামাঝি দামের সঙ্গে।</li>
            <li>ভুলের সম্ভাবনা কত % সেটা দামের ফারাক থেকে করা আন্দাজ, প্রমাণ নয়। <a href={source} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 font-medium text-primary underline underline-offset-4">অধিদপ্তরের পাতায় মিলিয়ে দেখুন<ArrowUpRightIcon className="size-4" aria-hidden /></a></li>
            <li>“দাম ঠিক করুন” চাপলে ঠিক দামটা লিখে সেভ করা যায়। সাইটে তখন আপনার লেখা দামটা দেখাবে, পাশে “সংশোধিত” লেখা থাকবে।</li>
            <li>“বাদ দিন” চাপলে দামটা সাইটে আর দেখাবে না। আসল সংখ্যা ডাটাবেজে যেমন ছিল তেমনই থাকে, পরে ফিরিয়েও আনা যায়।</li>
            <li>কম দাম বেশি দামের চেয়ে বড় হলে, বা দুটোর ফারাক ৫ গুণের বেশি হলে (খেজুরে ১০ গুণ), সাইট আগে থেকেই সেটা দেখায় না। “রাখুন” চাপলে দেখাবে।</li>
          </ul>
        </Panel>
      </div>
    </>
  );
}

function Cases({ state, days, products, districts }: Lists & { state: string; days: number }) {
  const { lost, refresh } = useAdmin();
  const { data, setData, error, setError, reload } = useData(useCallback(() => govReviewAction(state, days), [state, days]));
  const [shown, setShown] = useState(PAGE);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const cases = useMemo(() => groupSuspects(data?.rows ?? []), [data]);
  if (!data) return error ? <ErrorNote>{error}</ErrorNote> : <Waiting />;

  const send = async (rows: GovSuspect[], work: () => ReturnType<typeof govDecideAction>) => {
    setBusy(true);
    const res = await work().catch(() => ({ error: "ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।", signedOut: false }));
    setBusy(false);
    if (res.signedOut) lost();
    setError(res.error ?? "");
    if (res.error) return;
    const gone = new Set(rows);
    setData((old) => old && { ...old, total: old.total - gone.size, rows: old.rows.filter((r) => !gone.has(r)) });
    refresh();
  };
  const decide = (chosen: GovCase[], wrong: boolean | null) => send(chosen.flatMap((c) => c.rows), () => govDecideAction(keysOf(chosen), wrong));
  const correct = async (fixes: Fix[]) => {
    const rows = fixes.flatMap((f) => f.rows);
    const written = fixes.flatMap((f) => f.rows.map((r): GovFix => [r.place, r.day, r.good, r.unit, f.low, f.high]));
    await send(rows, () => govCorrectAction(written));
    // Changed once more: they stay in this list, with the new price.
    if (state === "edited") reload();
  };
  const sure = state === "waiting" ? cases.filter((c) => c.chance >= SURE) : [];
  const placeName = (id: string) => id === "all" ? "সারা দেশের গড়" : districts.find((d) => d.id === id)?.name_bn ?? id;

  return (
    <>
      <ErrorNote>{error}</ErrorNote>
      {data.unchecked > 0 && <p role="status" className="rounded-2xl border bg-card px-4 py-3 text-muted-foreground shadow-xs">আরও {num(data.unchecked)} সপ্তাহের দাম এখনো দেখা বাকি, ডাটাবেজ নিজে থেকে দেখছে।</p>}
      {!cases.length ? <p className="rounded-2xl border bg-card px-6 py-12 text-center shadow-xs">{EMPTY[state]}</p> : (
        <div className="flex min-h-10 flex-wrap items-center justify-between gap-3">
          <p><b>{num(cases.length)}টি</b> <span className="text-muted-foreground">সন্দেহ, বেশি সম্ভাবনারটা আগে{data.total > data.rows.length && "। এগুলো শেষ হলে বাকিগুলো আসবে"}</span></p>
          {sure.length > 1 && <Button variant="outline" disabled={busy} onClick={() => setAsking(true)}><Trash2Icon aria-hidden />{num(SURE)}% বা বেশি, {num(sure.length)}টি একসঙ্গে বাদ দিন</Button>}
        </div>
      )}
      <ul className="grid gap-3">
        {cases.slice(0, shown).map((c) => (
          <Case key={c.key} item={c} place={placeName(c.place)} product={products.find((p) => p.id === c.product_id)} state={state} busy={busy} onDecide={(wrong) => decide([c], wrong)} onCorrect={correct} />
        ))}
      </ul>
      {cases.length > shown && <Button variant="outline" className="justify-self-center" onClick={() => setShown(shown + PAGE)}>আরও দেখান, বাকি {num(cases.length - shown)}টি</Button>}
      <AlertDialog open={asking} onOpenChange={setAsking}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{num(sure.length)}টি একসঙ্গে বাদ দেবেন?</AlertDialogTitle>
            <AlertDialogDescription>যেগুলোর ভুল হওয়ার সম্ভাবনা {num(SURE)}% বা বেশি, সেগুলো সাইটে আর দেখাবে না। “বাদ দেওয়া” তালিকা থেকে পরে ফিরিয়ে আনা যাবে।</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>না, থাক</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => { setAsking(false); decide(sure, true); }}>বাদ দিন</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

const PRICES = 4;

function Case({ item: c, place, product: p, state, busy, onDecide, onCorrect }: {
  item: GovCase; place: string; product?: Product; state: string; busy: boolean; onDecide: (wrong: boolean | null) => void; onCorrect: (fixes: Fix[]) => void;
}) {
  const [editing, setEditing] = useState(false);
  const published = publishedIn(c.rows);
  // All of them are decided together, so the others are named too.
  const main = takaRange(c.worst.low, c.worst.high);
  const others = [...new Set(c.rows.map((r) => takaRange(r.low, r.high)))].filter((x) => x !== main);
  const tone = c.chance >= LIKELY ? "text-rise" : c.chance >= UNSURE ? "text-foreground" : "text-muted-foreground";
  const { here, country } = c.worst;
  return (
    <li className="grid gap-3 rounded-2xl border bg-card p-4 shadow-xs">
      <div className="flex items-start gap-3">
        {p && <ProductIcon id={p.picture} category={p.category_id} className="size-11" />}
        <div className="min-w-0 flex-1 wrap-anywhere">
          <h2 className="text-lg leading-tight font-semibold">{c.name}</h2>
          <p className="text-sm text-muted-foreground">{place} · {c.first === c.last ? dateLabel(c.first) : `${c.first.slice(0, 4) === c.last.slice(0, 4) ? dayLabel(c.first) : dateLabel(c.first)} থেকে ${dateLabel(c.last)}, ${num(c.rows.length)} দিন`}</p>
          <p className="mt-1.5"><span className="text-xl font-bold tabular-nums">{main}</span><span className="text-sm text-muted-foreground">/{c.unit_bn}</span></p>
          {state === "edited" && <ul className="mt-1 text-primary">{published.slice(0, PRICES).map((p) => p.fixed && <li key={p.key} className="font-medium tabular-nums">{published.length > 1 && `${takaRange(p.low, p.high)}-এর জায়গায় `}{FIXED}: {takaRange(...p.fixed)}</li>)}</ul>}
          {others.length > 0 && <p className="text-sm text-muted-foreground tabular-nums">এর মধ্যে আরও: {others.slice(0, PRICES).join(", ")}{others.length > PRICES && ` আর ${num(others.length - PRICES)}টি`}</p>}
        </div>
        <div className="grid w-24 shrink-0 justify-items-end gap-1 text-right sm:w-32">
          <p className={cn("text-2xl leading-none font-bold tabular-nums", tone)}>{num(c.chance)}%</p>
          <p className="text-sm text-muted-foreground">ভুলের সম্ভাবনা</p>
          <span aria-hidden className="h-1.5 w-full overflow-hidden rounded-full bg-muted"><span className={cn("block h-full rounded-full bg-current", tone)} style={{ width: `${c.chance}%` }} /></span>
        </div>
      </div>
      <div className="grid gap-1.5 rounded-xl bg-muted/60 p-3">
        <p>{reasonOf(c.worst)}</p>
        {(here || country) && (
          <p className="flex flex-wrap gap-x-4 text-sm text-muted-foreground">
            {here && <span>{c.place === "all" ? "আগে-পরে" : "এই জেলায় আগে-পরে"} <b className="font-semibold text-foreground tabular-nums">{takaRange(...here)}</b></span>}
            {country && <span>জেলাগুলোর মাঝামাঝি <b className="font-semibold text-foreground tabular-nums">{takaRange(...country)}</b></span>}
          </p>
        )}
        {state === "waiting" && <p><span className="text-muted-foreground">পরামর্শ:</span> <b className="font-semibold">{adviceOf(c.chance)}</b></p>}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{state === "edited" ? "সাইটে ঠিক করা দামটা দেখা যাচ্ছে" : (state === "waiting" ? c.onSite : state === "fine") ? "এখন সাইটে দেখা যাচ্ছে" : "এখন সাইটে দেখা যাচ্ছে না"}</p>
        <div className="flex flex-wrap gap-2">
          {state !== "wrong" && state !== "fine" && <Button size="sm" variant="outline" disabled={busy} aria-expanded={editing} onClick={() => setEditing(!editing)}><PencilIcon aria-hidden />{state === "edited" ? "আবার বদলান" : "দাম ঠিক করুন"}</Button>}
          {state === "waiting" ? (
            <>
              <Button size="sm" variant="secondary" disabled={busy} onClick={() => onDecide(false)}><CheckIcon aria-hidden />ঠিক আছে, রাখুন</Button>
              <Button size="sm" variant="destructive" disabled={busy} onClick={() => onDecide(true)}><Trash2Icon aria-hidden />ভুল, বাদ দিন</Button>
            </>
          ) : <Button size="sm" variant="secondary" disabled={busy} onClick={() => onDecide(null)}><Undo2Icon aria-hidden />আবার রিভিউতে দিন</Button>}
        </div>
      </div>
      {editing && <Editor published={published} unit={c.unit_bn} busy={busy} onSave={onCorrect} onCancel={() => setEditing(false)} />}
    </li>
  );
}

type Fix = { rows: GovSuspect[]; low: number; high: number };

/** Each price that was published can be put right. Those left empty stay as they are. */
function Editor({ published, unit, busy, onSave, onCancel }: {
  published: ReturnType<typeof publishedIn>; unit: string; busy: boolean; onSave: (fixes: Fix[]) => void; onCancel: () => void;
}) {
  const [written, setWritten] = useState<Record<string, [string, string]>>(() =>
    Object.fromEntries(published.flatMap((p) => p.fixed ? [[p.key, p.fixed.map((n) => num(n, 2)) as [string, string]]] : [])));
  const [error, setError] = useState("");
  const put = (key: string, low: string, high: string) => { setWritten((old) => ({ ...old, [key]: [low, high] })); setError(""); };
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const filled = published.filter((p) => written[p.key]?.some((x) => x.trim()));
    if (!filled.length) return setError("ঠিক দামটা লিখুন।");
    const fixes = filled.map((p): Fix => {
      const [low, high] = written[p.key].map(parseNumber);
      // One number is enough when both are the same.
      return { rows: p.rows, low: Number.isNaN(low) && !written[p.key][0].trim() ? high : low, high: Number.isNaN(high) && !written[p.key][1].trim() ? low : high };
    });
    if (!fixes.every((f) => f.low > 0 && f.high >= f.low)) return setError("দাম সংখ্যায় লিখুন। কম দাম বেশি দামের চেয়ে বড় হতে পারবে না।");
    onSave(fixes);
  };
  return (
    <form className="grid gap-4 border-t pt-4" onSubmit={save} noValidate>
      <p className="text-muted-foreground">ঠিক দামটা লিখুন, প্রতি {unit}। সাইটে এই দামের পাশে “{FIXED}” লেখা থাকবে, আর অধিদপ্তরের আসল সংখ্যা ডাটাবেজে থেকে যাবে।{published.length > 1 && " যেটা খালি রাখবেন সেটা বদলাবে না।"}</p>
      <ul className="grid max-h-96 gap-4 overflow-y-auto p-0.5">
        {published.map((p) => {
          const [low, high] = written[p.key] ?? ["", ""], name = takaRange(p.low, p.high);
          return (
            <li key={p.key} className="grid gap-2">
              <p><b className="font-semibold tabular-nums">{name}</b> <span className="text-sm text-muted-foreground">লেখা ছিল{p.rows.length > 1 ? `, ${num(p.rows.length)} দিন` : ""}</span></p>
              <div className="flex items-center gap-2">
                <Input inputMode="decimal" autoComplete="off" className="w-28" placeholder="কম দাম" aria-label={`${name}-এর জায়গায় কম দাম`} value={low} onChange={(e) => put(p.key, e.target.value, high)} />
                <span className="text-muted-foreground">থেকে</span>
                <Input inputMode="decimal" autoComplete="off" className="w-28" placeholder="বেশি দাম" aria-label={`${name}-এর জায়গায় বেশি দাম`} value={high} onChange={(e) => put(p.key, low, e.target.value)} />
              </div>
              <div className="flex flex-wrap gap-2">
                {fixesFor(p.rows[0]).map((f) => (
                  <button key={f.label} type="button" onClick={() => put(p.key, num(f.low, 2), num(f.high, 2))}
                    className="min-h-9 rounded-full border bg-muted/50 px-3 text-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/40">{f.label} <b className="font-semibold tabular-nums">{takaRange(f.low, f.high)}</b></button>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
      <ErrorNote>{error}</ErrorNote>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={busy}><CheckIcon aria-hidden />{busy ? "সেভ হচ্ছে…" : "সেভ করুন"}</Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>থাক</Button>
      </div>
    </form>
  );
}
