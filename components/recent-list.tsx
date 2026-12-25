import { relativeDay, taka } from "@/lib/format";
import type { District, Product, RecentReport } from "@/lib/types";
import { FlagButton } from "./flag-button";

export const placeOf = (r: RecentReport, districts: District[]) =>
  [r.market_name, districts.find((d) => d.id === r.district_id)?.name_bn].filter(Boolean).join(", ");

/** The newest buyers' prices of one product. */
export function RecentList({ rows, product, districts, today }: {
  rows: RecentReport[]; product: Product; districts: District[]; today: string;
}) {
  if (!rows.length) return <p className="py-6 text-center text-muted-foreground">এখনো কেউ দাম দেয়নি।</p>;
  return (
    <ul className="divide-y">
      {rows.map((r) => {
        const place = placeOf(r, districts);
        return (
          <li key={r.id} className="flex items-center gap-3 py-2.5">
            <div className="min-w-0 flex-1 wrap-anywhere">
              <span className="font-medium">{place}</span>
              <p className="text-sm text-muted-foreground">{relativeDay(r.bought_on, today)}{r.kind_bn && ` · ${r.kind_bn}`}</p>
            </div>
            <div className="grid justify-items-end">
              <p className="whitespace-nowrap"><b className="tabular-nums">{taka(r.unit_price)}</b><span className="text-sm text-muted-foreground">/{r.unit_bn}</span></p>
              <FlagButton id={r.id} what={`${product.name_bn}, ${place}, ${taka(r.unit_price)}/${r.unit_bn}`} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
