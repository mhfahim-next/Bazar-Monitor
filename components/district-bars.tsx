"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { num, taka } from "@/lib/format";
import type { District, DistrictPrice } from "@/lib/types";
import { QuickLink } from "@/components/quick-link";

const FIRST = 12;

export function DistrictBars({ rows, districts, product, unit, current }: {
  rows: DistrictPrice[]; districts: District[]; product: string; unit: string; current: string | null;
}) {
  const [all, setAll] = useState(false);
  const [order, setOrder] = useState("low");
  if (!rows.length) return <p className="py-6 text-center text-muted-foreground">গত ৩০ দিনে কোনো জেলা থেকে দাম আসেনি।</p>;
  const max = Math.max(...rows.map((r) => r.median));
  const sorted = order === "high" ? [...rows].reverse() : rows;
  const shown = all ? sorted : sorted.filter((r, i) => i < FIRST || r.district_id === current);
  return (
    <div className="grid gap-4">
      {rows.length > 1 && (
        <ToggleGroup aria-label="সাজানো" variant="outline" value={[order]} onValueChange={(v: string[]) => v[0] && setOrder(v[0])}>
          <ToggleGroupItem value="low">কম দাম আগে</ToggleGroupItem>
          <ToggleGroupItem value="high">বেশি দাম আগে</ToggleGroupItem>
        </ToggleGroup>
      )}
      <ul>
        {shown.map((r) => (
          <li key={r.district_id}>
            <QuickLink href={`/product/${product}?district=${r.district_id}&unit=${unit}`} scroll={false}
              aria-current={r.district_id === current || undefined}
              title={`${taka(r.low)} থেকে ${taka(r.high)}, ${num(r.reports)}টি দাম`}
              className="group grid grid-cols-[1fr_auto_2.8rem] items-center gap-x-3 gap-y-1 py-2 sm:grid-cols-[9rem_1fr_4rem_2.8rem]">
              <span className="group-hover:underline group-aria-[current]:font-bold">{districts.find((d) => d.id === r.district_id)?.name_bn}</span>
              <span className="col-span-3 row-start-2 sm:col-span-1 sm:row-start-auto">
                <span style={{ width: `${(r.median / max) * 100}%` }}
                  className="block h-3 rounded-r bg-chart-1/35 group-hover:bg-chart-1/60 group-aria-[current]:bg-chart-1" />
              </span>
              <b className="text-right tabular-nums">{taka(r.median)}</b>
              <span className="text-right text-sm text-muted-foreground tabular-nums">{num(r.reports)}টি</span>
            </QuickLink>
          </li>
        ))}
      </ul>
      {rows.length > FIRST && (
        <Button variant="outline" onClick={() => setAll(!all)}>{all ? "কম দেখুন" : `সব ${num(rows.length)}টি জেলা দেখুন`}</Button>
      )}
    </div>
  );
}
