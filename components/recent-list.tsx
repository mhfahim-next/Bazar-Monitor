import Link from "next/link";
import { relativeDay, taka } from "@/lib/format";
import type { District, Product, RecentReport } from "@/lib/types";
import { FlagButton } from "./flag-button";
import { ProductIcon } from "./product-icon";

export const placeOf = (r: RecentReport, districts: District[]) =>
  [r.market_name, districts.find((d) => d.id === r.district_id)?.name_bn].filter(Boolean).join(", ");

export function RecentList({ rows, products, districts, today, showProduct = true }: {
  rows: RecentReport[]; products: Product[]; districts: District[]; today: string; showProduct?: boolean;
}) {
  if (!rows.length) return <p className="py-6 text-center text-muted-foreground">এখনো কেউ দাম দেয়নি।</p>;
  return (
    <ul className="divide-y">
      {rows.map((r) => {
        const p = products.find((x) => x.id === r.product_id);
        const place = placeOf(r, districts);
        return (
          <li key={r.id} className="flex items-center gap-3 py-2.5">
            {showProduct && p && <ProductIcon id={p.picture} category={p.category_id} className="size-10 rounded-lg" />}
            <div className="min-w-0 flex-1 wrap-anywhere">
              {showProduct
                ? <Link href={`/product/${r.product_id}?unit=${r.unit_bn}`} className="font-semibold hover:underline">{p?.name_bn}</Link>
                : <span className="font-medium">{place}</span>}
              <p className="text-sm text-muted-foreground">{showProduct ? `${place} · ` : ""}{relativeDay(r.bought_on, today)}</p>
            </div>
            <div className="grid justify-items-end">
              <p className="whitespace-nowrap"><b className="tabular-nums">{taka(r.unit_price)}</b><span className="text-sm text-muted-foreground">/{r.unit_bn}</span></p>
              <FlagButton id={r.id} what={`${p?.name_bn}, ${place}, ${taka(r.unit_price)}/${r.unit_bn}`} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
