import Link from "next/link";
import { dayLabel, num, taka, takaRange } from "@/lib/format";
import type { GovSummary, Overview, Product } from "@/lib/types";
import { priceIn } from "@/lib/units";
import { Change } from "./change";
import { ProductIcon } from "./product-icon";

export function PriceCard({ product: p, prices, official, newest, at }: {
  product: Product; prices: Overview[]; official?: GovSummary;
  /** The day named above the list. An older official price says its own day. */
  newest?: string; at: string;
}) {
  // The usual unit, unless only another one has a price. Others with a fresh price go underneath.
  const rows = p.units.flatMap((u) => priceIn(prices, p.id, u) ?? []);
  const o = rows.find((r) => r.median) ?? rows[0];
  const unit = o?.unit_bn ?? p.unit_bn;
  const others = rows.filter((r) => r !== o && r.median);
  const price = o?.median ?? o?.last_price;
  return (
    <li className="relative flex items-center gap-3 rounded-2xl border bg-card p-2.5 pr-4 transition-colors focus-within:border-primary hover:border-primary">
      <ProductIcon id={p.picture} category={p.category_id} className="size-16" />
      <div className="min-w-0 flex-1">
        <Link href={`/product/${p.id}?${at}&unit=${unit}`} className="text-lg leading-tight font-semibold after:absolute after:inset-0 after:rounded-2xl">
          {p.name_bn}
        </Link>
        <p className="text-sm text-muted-foreground">
          {o?.median ? `${num(o.reports)}টি দাম থেকে` : price ? `শেষ দাম, ${dayLabel(o!.last_on!)}` : "ক্রেতাদের দাম আসেনি"}
        </p>
        {others.map((r) => (
          <p key={r.unit_bn} className="text-sm">{r.unit_bn} হিসাবে <b className="tabular-nums">{taka(r.median!)}</b></p>
        ))}
        {official && (
          <p className="text-sm">
            সরকারি <b className="whitespace-nowrap tabular-nums">{takaRange(official.low, official.high)}</b>/{official.unit_bn}
            {official.on_date !== newest && <span className="text-muted-foreground">, {dayLabel(official.on_date)}</span>}
          </p>
        )}
      </div>
      {price ? (
        <div className="grid justify-items-end gap-0.5">
          <p className="whitespace-nowrap">
            <span className={`text-2xl leading-none font-bold tabular-nums ${o?.median ? "" : "text-muted-foreground"}`}>{taka(price)}</span>
            <span className="text-sm text-muted-foreground">/{unit}</span>
          </p>
          {o?.median && <Change now={o.median} before={o.prev_median} />}
        </div>
      ) : (
        <Link href={`/add?product=${p.id}&${at}`} className="relative z-10 rounded-lg bg-secondary px-3 py-2.5 text-[15px] font-semibold text-secondary-foreground hover:bg-primary hover:text-primary-foreground">
          দাম দিন
        </Link>
      )}
    </li>
  );
}
