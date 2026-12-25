import { change } from "@/lib/format";
import type { Overview, Product } from "@/lib/types";
import { ENOUGH } from "@/lib/units";
import { Change } from "./change";
import { ProductIcon } from "./product-icon";
import { QuickLink } from "@/components/quick-link";

const EACH = 4;

/** What rose and fell most since last week. */
export function Movers({ products, prices, at }: { products: Product[]; prices: Overview[]; at: string }) {
  const moved = prices
    .filter((o) => o.reports >= ENOUGH && (o.prev_reports ?? 0) >= ENOUGH)
    .map((o) => ({ o, pct: change(o.median, o.prev_median), p: products.find((p) => p.id === o.product_id) }))
    .filter((m) => m.pct !== null && m.p)
    .sort((a, b) => b.pct! - a.pct!);
  const groups = [
    { title: "যা বাড়ল", rows: moved.filter((m) => m.pct! > 0).slice(0, EACH) },
    { title: "যা কমল", rows: moved.filter((m) => m.pct! < 0).reverse().slice(0, EACH) },
  ].filter((g) => g.rows.length);
  if (!groups.length) return null;
  return (
    <section aria-label="গত সপ্তাহের চেয়ে দামের বদল" className="grid gap-3 sm:grid-cols-2">
      {groups.map((g) => (
        <div key={g.title} className="min-w-0 rounded-2xl bg-card p-3.5 shadow-xs border">
          <h2 className="font-semibold">{g.title} <span className="text-sm font-normal text-muted-foreground">গত সপ্তাহের চেয়ে</span></h2>
          {/* "relative" keeps the text for screen readers inside this row. Without it a phone makes the whole page wider. */}
          <ul className="relative -mx-3.5 mt-2 flex gap-2 overflow-x-auto px-3.5 [scrollbar-width:none] sm:flex-wrap">
            {g.rows.map(({ o, p }) => (
              <li key={`${o.product_id} ${o.unit_bn}`} className="shrink-0">
                <QuickLink href={`/product/${p!.id}?${at}&unit=${o.unit_bn}`} className="flex items-center gap-2 rounded-xl bg-muted py-1 pr-2 pl-1 font-medium hover:bg-secondary">
                  <ProductIcon id={p!.picture} category={p!.category_id} className="size-8 rounded-lg" />
                  {p!.name_bn}{o.unit_bn !== p!.unit_bn && ` (${o.unit_bn})`}
                  <Change now={o.median} before={o.prev_median} />
                </QuickLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
