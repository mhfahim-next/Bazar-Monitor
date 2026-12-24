"use client";

import { MinusIcon, PlusIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { num, taka } from "@/lib/format";
import { type BasketItem, useBasket, useFavourites } from "@/lib/stored";
import type { Overview, Product } from "@/lib/types";
import { priceIn, quantityLabel, stepsFor } from "@/lib/units";
import { ProductIcon } from "./product-icon";
import { SearchBox, matchProducts } from "./search-box";

const priceOf = (rows: Overview[], id: string, unit: string) => {
  const o = priceIn(rows, id, unit);
  return o?.median ?? o?.last_price ?? null;
};

export function Basket({ products, here, everywhere, place }: {
  products: Product[]; here: Overview[]; everywhere: Overview[]; place: string | null;
}) {
  const [items, setItems] = useBasket();
  const [favourites] = useFavourites();
  const [query, setQuery] = useState("");
  if (!items) return <p className="py-6 text-muted-foreground" role="status">ফর্দ আনা হচ্ছে…</p>;

  const rows = items.flatMap((item) => {
    const p = products.find((x) => x.id === item.id);
    if (!p || !p.units.includes(item.unit)) return [];
    const local = priceOf(here, p.id, item.unit);
    return [{ item, p, price: local ?? priceOf(everywhere, p.id, item.unit), borrowed: !!place && local === null }];
  });
  const total = rows.reduce((n, r) => n + (r.price ?? 0) * r.item.qty, 0);
  const unknown = rows.filter((r) => r.price === null).length;
  const isIn = (p: Product) => items.some((i) => i.id === p.id);
  const found = query.trim()
    ? matchProducts(products, query, "all").slice(0, 8)
    : products.filter((p) => favourites?.includes(p.id) && !isIn(p));

  // Start in the unit that has a price here, so the total is complete more often.
  const add = (p: Product) => {
    const unit = p.units.find((u) => priceOf(here, p.id, u) !== null) ?? p.unit_bn;
    setItems((old) => old.some((i) => i.id === p.id) ? old : [...old, { id: p.id, unit, qty: p.category_id === "mosla" && unit === "কেজি" ? 0.25 : 1 }]);
    setQuery("");
  };
  const change = (id: string, next: Partial<BasketItem>) => setItems((old) => old.map((i) => i.id === id ? { ...i, ...next } : i));

  return (
    <div className="grid gap-5">
      <div className="grid gap-3">
        <SearchBox value={query} onChange={setQuery} onEnter={() => query.trim() && found[0] && add(found[0])} />
        {!query.trim() && found.length > 0 && <p className="text-muted-foreground">আপনার পছন্দের থেকে</p>}
        {found.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {found.map((p) => (
              <li key={p.id}>
                <button type="button" disabled={isIn(p)} onClick={() => add(p)}
                  className="flex items-center gap-2 rounded-xl border bg-card py-1.5 pr-3 pl-1.5 font-medium outline-none hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/40 disabled:opacity-60">
                  <ProductIcon id={p.picture} category={p.category_id} className="size-9 rounded-lg" />
                  {p.name_bn}{isIn(p) ? <span className="text-sm text-muted-foreground">আছে</span> : <PlusIcon className="size-4 text-primary" aria-label="যোগ করুন" />}
                </button>
              </li>
            ))}
          </ul>
        )}
        {query.trim() && !found.length && <p className="text-muted-foreground">“{query}” পাওয়া যায়নি। অন্য বানানে খুঁজুন।</p>}
      </div>

      {rows.length ? (
        <>
          <ul className="grid gap-2.5">
            {rows.map(({ item, p, price, borrowed }) => {
              const steps = stepsFor(item.unit, p.category_id);
              const less = steps.findLast((s) => s < item.qty);
              const more = steps.find((s) => s > item.qty);
              return (
                <li key={p.id} className="grid grid-cols-[auto_1fr_auto_auto] items-center gap-x-3 gap-y-2 rounded-2xl border bg-card p-2.5">
                  <ProductIcon id={p.picture} category={p.category_id} />
                  <div className="min-w-0">
                    <p className="text-lg leading-tight font-semibold">{p.name_bn}</p>
                    <p className="text-sm text-muted-foreground">
                      {price === null ? "দাম জানা নেই" : `প্রতি ${item.unit} ${taka(price)}${borrowed ? ", সারা দেশের দাম" : ""}`}
                    </p>
                  </div>
                  <b className="text-xl tabular-nums">{price === null ? "–" : taka(price * item.qty)}</b>
                  <Button type="button" variant="ghost" size="icon" aria-label={`${p.name_bn} বাদ দিন`} onClick={() => setItems((old) => old.filter((i) => i.id !== p.id))}>
                    <XIcon className="size-5 text-muted-foreground" aria-hidden />
                  </Button>
                  <div className="col-span-4 flex flex-wrap items-center gap-2">
                    <Button type="button" variant="outline" size="icon" disabled={less === undefined} aria-label={`${p.name_bn} কমান`} onClick={() => change(p.id, { qty: less })}><MinusIcon aria-hidden /></Button>
                    <span className="min-w-20 text-center font-semibold" aria-live="polite">{quantityLabel(item.qty, item.unit)}</span>
                    <Button type="button" variant="outline" size="icon" disabled={more === undefined} aria-label={`${p.name_bn} বাড়ান`} onClick={() => change(p.id, { qty: more })}><PlusIcon aria-hidden /></Button>
                    {p.units.length > 1 && (
                      <select aria-label={`${p.name_bn} কী হিসাবে`} value={item.unit} onChange={(e) => change(p.id, { unit: e.target.value, qty: 1 })}
                        className="h-11 rounded-xl border bg-card px-2">
                        {p.units.map((u) => <option key={u} value={u}>{u}</option>)}
                      </select>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="sticky bottom-20 rounded-2xl bg-primary p-4 text-primary-foreground shadow-lg sm:bottom-4" role="status">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-lg font-semibold">আনুমানিক মোট</span>
              <strong className="text-4xl leading-none font-extrabold tabular-nums">{taka(total)}</strong>
            </div>
            {unknown > 0 && <p className="mt-1 text-[15px]">{num(unknown)}টি পণ্যের দাম জানা নেই, ওগুলো এতে ধরা হয়নি।</p>}
          </div>
          <Button type="button" variant="ghost" className="justify-self-start text-muted-foreground" onClick={() => setItems(() => [])}>পুরো ফর্দ মুছুন</Button>
        </>
      ) : (
        <p className="rounded-2xl border bg-card px-6 py-10 text-center text-lg">ফর্দ খালি। উপরে নাম লিখে পণ্য যোগ করুন, মোট খরচ নিজেই দেখাবে।</p>
      )}
    </div>
  );
}
