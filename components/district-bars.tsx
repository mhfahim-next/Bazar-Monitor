"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { num } from "@/lib/format";
import type { District } from "@/lib/types";
import { cn } from "@/lib/utils";
import { QuickLink } from "@/components/quick-link";

const FIRST = 12;

/** Rows come cheapest first. */
export function DistrictBars({ rows, districts, current, official, link }: {
  rows: { district_id: string; value: number; label: string; note: string; title?: string }[];
  districts: District[]; current: string | null; official?: boolean; link: (district: string) => string;
}) {
  const [all, setAll] = useState(false);
  const [order, setOrder] = useState("low");
  if (!rows.length) return <p className="py-6 text-center text-muted-foreground">গত ৩০ দিনে কোনো জেলা থেকে দাম আসেনি।</p>;
  const max = Math.max(...rows.map((r) => r.value));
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
            <QuickLink href={link(r.district_id)} scroll={false} aria-current={r.district_id === current || undefined} title={r.title}
              className={cn("group grid items-center gap-x-3 gap-y-1 py-2", official ? "grid-cols-[1fr_auto_5.5rem]" : "grid-cols-[1fr_auto_2.8rem] sm:grid-cols-[9rem_1fr_4rem_2.8rem]")}>
              <span className="group-hover:underline group-aria-[current]:font-bold">{districts.find((d) => d.id === r.district_id)?.name_bn}</span>
              <span className={cn("col-span-3 row-start-2", !official && "sm:col-span-1 sm:row-start-auto")}>
                <span style={{ width: `${(r.value / max) * 100}%` }}
                  className={cn("block rounded-r", official ? "h-2 bg-chart-2/35 group-hover:bg-chart-2/60 group-aria-[current]:bg-chart-2" : "h-3 bg-chart-1/35 group-hover:bg-chart-1/60 group-aria-[current]:bg-chart-1")} />
              </span>
              <b className="text-right tabular-nums">{r.label}</b>
              <span className="text-right text-sm text-muted-foreground tabular-nums">{r.note}</span>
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
