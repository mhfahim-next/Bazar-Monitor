"use client";

import { useState } from "react";
import { change, dayLabel, num } from "@/lib/format";
import { useFavourites } from "@/lib/stored";
import type { GovSummary, Overview, Product } from "@/lib/types";
import { CategoryCards, CategoryFilter, categoriesOf } from "./category-filter";
import { ChangeCount } from "./change";
import { Movers } from "./movers";
import { PriceCard } from "./price-card";
import { RequestProduct } from "./request-product";
import { SearchBox, matchProducts } from "./search-box";
import { trackSpotlight } from "./velora/spotlight";

export function PriceBoard({ products, prices, official, district }: {
  products: Product[]; prices: Overview[]; official: GovSummary[]; district: string | null;
}) {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("all");
  const [favourites] = useFavourites();
  const at = `district=${district ?? "all"}`;
  const shown = matchProducts(products, query, cat);
  const gov = new Map(official.map((o) => [o.product_id, o]));
  const newest = official.map((o) => o.on_date).sort().at(-1);
  // Products with a buyer's price go first in their section, then those with only an official one.
  const priced = new Set(prices.map((p) => p.product_id));
  const rank = (p: Product) => (priced.has(p.id) ? 0 : gov.has(p.id) ? 1 : 2);
  const mine = products.filter((p) => favourites?.includes(p.id));
  const everything = cat === "all" && !query.trim();

  // Only of what is on the screen, so picking a category tells how that one is doing.
  const trends = shown.flatMap((p) => gov.get(p.id)?.trend ?? []);
  const moves = trends.map((t) => change(t.now, t.before) ?? 0);
  const since = trends.map((t) => t.since).sort().at(-1);

  const section = (name: string, rows: Product[]) => (
    <section key={name} className="mt-4">
      <h2 className="mb-3 text-xl font-bold">{name} <span className="text-sm font-normal text-muted-foreground">{num(rows.length)}টি</span></h2>
      <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {rows.map((p) => <PriceCard key={p.id} product={p} prices={prices} official={gov.get(p.id)} newest={newest} at={at} />)}
      </ul>
    </section>
  );

  return (
    <div className="grid min-w-0 gap-4" onMouseMove={trackSpotlight}>
      <div className="flex min-w-0 flex-wrap items-end justify-between gap-x-6 gap-y-4 sm:mb-2">
        <h2 className="text-2xl font-bold sm:text-3xl">কোনটার দাম খুঁজছেন?</h2>
        <div className="w-full sm:w-80"><SearchBox value={query} onChange={setQuery} /></div>
      </div>
      <div className="max-sm:hidden"><CategoryCards products={products} value={cat} onChange={setCat} /></div>
      <div className="min-w-0 sm:hidden"><CategoryFilter products={products} value={cat} onChange={setCat} /></div>
      {since && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <ChangeCount way="up" count={moves.filter((m) => m > 0).length} />
          <ChangeCount way="down" count={moves.filter((m) => m < 0).length} />
          <ChangeCount way="same" count={moves.filter((m) => !m).length} />
          <span className="text-muted-foreground">সরকারি দাম, {dayLabel(since)} তারিখের তুলনায়</span>
        </div>
      )}
      {everything && <Movers products={products} prices={prices} at={at} />}
      {everything && mine.length > 0 && section("আপনার পছন্দের", mine)}
      {!shown.length && (
        <>
          <p className="pt-4 text-center text-muted-foreground">“{query}” এখানে পাওয়া যায়নি। অন্য বানানে খুঁজুন, বা “সব” বেছে নিন।</p>
          <RequestProduct suggestion={query} />
        </>
      )}
      {categoriesOf(shown).map((c) => section(c.name,
        shown.filter((p) => p.category_id === c.id).sort((a, b) => rank(a) - rank(b))))}
    </div>
  );
}
