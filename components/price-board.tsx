"use client";

import { useState } from "react";
import { useFavourites } from "@/lib/stored";
import type { GovSummary, Overview, Product } from "@/lib/types";
import { CategoryFilter, categoriesOf } from "./category-filter";
import { Movers } from "./movers";
import { PriceCard } from "./price-card";
import { RequestProduct } from "./request-product";
import { SearchBox, matchProducts } from "./search-box";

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

  const section = (name: string, rows: Product[]) => (
    <section key={name} className="mt-2">
      <h2 className="mb-3 text-xl font-bold">{name}</h2>
      <ul className="grid gap-2.5 md:grid-cols-2">
        {rows.map((p) => <PriceCard key={p.id} product={p} prices={prices} official={gov.get(p.id)} newest={newest} at={at} />)}
      </ul>
    </section>
  );

  return (
    <div className="grid min-w-0 gap-4">
      <SearchBox value={query} onChange={setQuery} />
      <CategoryFilter products={products} value={cat} onChange={setCat} />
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
