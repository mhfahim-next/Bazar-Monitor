"use client";

import { useState } from "react";
import { addProductAction, productsAction, setActiveAction, setTypicalAction } from "@/app/admin/actions";
import { ErrorNote } from "@/components/captcha-box";
import { categoriesOf } from "@/components/category-filter";
import { ProductIcon } from "@/components/product-icon";
import { SearchBox } from "@/components/search-box";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { parseNumber, searchKey, taka } from "@/lib/format";
import type { AdminProduct, Product } from "@/lib/types";
import { useList } from "./use-list";

const UNITS = ["কেজি", "পিস", "হালি", "লিটার", "আঁটি", "শত", "প্যাকেট"];
const SELECT = "h-12 w-full rounded-xl border border-input bg-card px-3 text-base font-normal";
const FIELD = "grid gap-1.5 font-semibold";

export function Products({ listed, suggestion }: { listed: Product[]; suggestion: string }) {
  const { rows, setRows, error, reload, run } = useList<AdminProduct>(productsAction);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<{ key: string; text: string } | null>(null);
  const q = searchKey(query);
  const shown = (rows ?? []).filter((r) => (q ? searchKey(`${r.name_bn}|${r.id}`).includes(q) : !r.active));

  const save = async (r: AdminProduct) => {
    if (await run(setTypicalAction(r.id, r.unit_bn, parseNumber(editing!.text)))) { setEditing(null); reload(); }
  };
  const toggle = async (r: AdminProduct) => {
    if (await run(setActiveAction(r.id, !r.active))) setRows((all) => all!.map((x) => x.id === r.id ? { ...x, active: !r.active } : x));
  };

  return (
    <div className="grid gap-6">
      <AddForm listed={listed} suggestion={suggestion} run={run} onAdded={reload} />
      <section className="grid gap-3">
        <h2 className="text-xl font-bold">পণ্যের তালিকা</h2>
        <p className="text-muted-foreground">নাম লিখে খুঁজুন। সাধারণ দামের পাঁচ ভাগের এক ভাগ থেকে পাঁচ গুণ পর্যন্ত দাম নেওয়া হয়, এর বাইরে হলে ফেরত যায়।</p>
        <SearchBox value={query} onChange={setQuery} />
        <ErrorNote>{error}</ErrorNote>
        <ul className="grid gap-2">
          {shown.map((r, i) => {
            const key = `${r.id} ${r.unit_bn}`;
            return (
              <li key={key} className="flex flex-wrap items-center gap-3 rounded-2xl bg-card shadow-xs border p-2.5">
                <ProductIcon id={r.picture} category={r.category_id} className="size-11" />
                <div className="min-w-36 flex-1">
                  <p className="font-semibold">{r.name_bn} {!r.active && <span className="text-sm font-normal text-destructive">লুকানো</span>}</p>
                  <p className="text-sm text-muted-foreground">প্রতি {r.unit_bn} সাধারণত {taka(r.typical)}, নেওয়া হয় {taka(r.min_price)} থেকে {taka(r.max_price)}</p>
                </div>
                {editing?.key === key ? (
                  <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); save(r); }}>
                    <Input autoFocus inputMode="decimal" className="h-9 w-24" aria-label={`${r.name_bn}, সাধারণ দাম`} value={editing.text} onChange={(e) => setEditing({ key, text: e.target.value })} />
                    <Button size="sm" type="submit">রাখুন</Button>
                    <Button size="sm" type="button" variant="ghost" onClick={() => setEditing(null)}>থাক</Button>
                  </form>
                ) : <Button size="sm" variant="outline" onClick={() => setEditing({ key, text: "" })}>দাম বদলান</Button>}
                {shown.findIndex((x) => x.id === r.id) === i && (
                  <Button size="sm" variant={r.active ? "ghost" : "secondary"} onClick={() => toggle(r)}>{r.active ? "লুকান" : "ফিরিয়ে আনুন"}</Button>
                )}
              </li>
            );
          })}
        </ul>
        {rows && q && !shown.length && <p className="text-muted-foreground">“{query}” পাওয়া যায়নি।</p>}
      </section>
    </div>
  );
}

function AddForm({ listed, suggestion, run, onAdded }: {
  listed: Product[]; suggestion: string; run: ReturnType<typeof useList>["run"]; onAdded: () => void;
}) {
  const blank = { nameBn: suggestion, nameEn: "", category: "sobji", unit: "কেজি", typical: "", picture: "", otherUnit: "", otherTypical: "" };
  const [f, setF] = useState(blank);
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof blank) => (e: { target: { value: string } }) => { setSaved(""); setF((old) => ({ ...old, [k]: e.target.value, ...(k === "category" && { picture: "" }) })); };
  const pictures = listed.filter((p) => p.category_id === f.category);
  // The chosen one may have been hidden since.
  const shownIn = pictures.find((p) => p.id === f.picture) ?? pictures[0];
  const picture = shownIn?.id ?? "";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const ok = await run(addProductAction({
      id: f.nameEn.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
      nameBn: f.nameBn, nameEn: f.nameEn, category: f.category, unit: f.unit, typical: parseNumber(f.typical), picture,
      otherUnit: f.otherUnit || null, otherTypical: f.otherUnit ? parseNumber(f.otherTypical) : null,
    }));
    setBusy(false);
    if (ok) { setSaved(f.nameBn); setF({ ...blank, nameBn: "", category: f.category }); onAdded(); }
  };

  return (
    <form onSubmit={submit} className="grid gap-4 rounded-2xl bg-card shadow-xs border p-5">
      <h2 className="text-xl font-bold">নতুন পণ্য যোগ করুন</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={FIELD}>বাংলা নাম<Input required maxLength={40} value={f.nameBn} onChange={set("nameBn")} /></label>
        <label className={FIELD}>ইংরেজি নাম<Input required maxLength={40} value={f.nameEn} onChange={set("nameEn")} placeholder="Taro flower" /></label>
        <label className={FIELD}>ধরন
          <select className={SELECT} value={f.category} onChange={set("category")}>{categoriesOf(listed).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        </label>
        <div className={FIELD}><label htmlFor="picture">কোন পণ্যের ছবি দেখাবে?</label>
          <div className="flex items-center gap-2">
            {shownIn && <ProductIcon id={shownIn.picture} category={f.category} className="size-12" />}
            <select id="picture" className={SELECT} value={picture} onChange={set("picture")}>{pictures.map((p) => <option key={p.id} value={p.id}>{p.name_bn}</option>)}</select>
          </div>
        </div>
        <label className={FIELD}>কী হিসাবে বিক্রি হয়?
          <select className={SELECT} value={f.unit} onChange={set("unit")}>{UNITS.map((u) => <option key={u}>{u}</option>)}</select>
        </label>
        <label className={FIELD}>প্রতি {f.unit} সাধারণত কত টাকা?<Input required inputMode="decimal" value={f.typical} onChange={set("typical")} /></label>
        <label className={FIELD}>আর কোনো হিসাবে?
          <select className={SELECT} value={f.otherUnit} onChange={set("otherUnit")}><option value="">না</option>{UNITS.filter((u) => u !== f.unit).map((u) => <option key={u}>{u}</option>)}</select>
        </label>
        {f.otherUnit && <label className={FIELD}>প্রতি {f.otherUnit} সাধারণত কত টাকা?<Input required inputMode="decimal" value={f.otherTypical} onChange={set("otherTypical")} /></label>}
      </div>
      {saved && <p className="font-medium text-primary" role="status">“{saved}” যোগ হয়েছে।</p>}
      <Button type="submit" className="justify-self-start" disabled={busy}>{busy ? "যোগ হচ্ছে…" : "যোগ করুন"}</Button>
    </form>
  );
}
