"use client";

import { useState } from "react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { monthLabel, num, taka } from "@/lib/format";
import { type Spent, spending } from "@/lib/my-spending";
import type { MyReport, Product } from "@/lib/types";

/** What the person's own prices add up to in a month. */
export function MySpending({ rows, products }: { rows: MyReport[]; products: Product[] }) {
  const [picked, setPicked] = useState("");
  const months = spending(rows, products), m = months.find((x) => x.month === picked) ?? months[0];
  if (!m) return null;
  return (
    <section className="rounded-2xl border bg-card p-4 shadow-xs sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">আমার বাজার খরচ</h2>
        {months.length > 1 && (
          <ToggleGroup aria-label="মাস" variant="outline" size="sm" className="flex-wrap" value={[m.month]} onValueChange={(v: string[]) => v[0] && setPicked(v[0])}>
            {months.slice(0, 3).map((x) => <ToggleGroupItem key={x.month} value={x.month}>{monthLabel(x.month)}</ToggleGroupItem>)}
          </ToggleGroup>
        )}
      </div>
      <p className="mt-3 text-4xl leading-tight font-bold tabular-nums">{taka(m.total)}</p>
      <p className="text-muted-foreground">{monthLabel(m.month)}, {num(m.days)} দিনে {num(m.count)}টি জিনিস{m.partial && `, শুধু সবশেষ ${num(m.count)}টির হিসাব`}</p>
      <div className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2">
        <Bars title="কোন খাতে" rows={m.groups} />
        <Bars title="কোন জিনিসে" rows={m.products} />
      </div>
      <p className="mt-4 text-sm text-muted-foreground">শুধু এখানে লেখা জিনিসগুলোর যোগফল। এই হিসাব শুধু এই ডিভাইসে দেখা যায়।</p>
    </section>
  );
}

const SHOWN = 5;
function Bars({ title, rows }: { title: string; rows: Spent[] }) {
  const rest = rows.slice(SHOWN).reduce((sum, r) => sum + r.total, 0);
  return (
    <div>
      <h3 className="mb-2 font-semibold text-muted-foreground">{title}</h3>
      <ul className="grid gap-2.5">
        {rows.slice(0, SHOWN).map((r) => (
          <li key={r.id}>
            <p className="flex justify-between gap-3 leading-tight"><span className="min-w-0 wrap-anywhere">{r.name}</span><b className="shrink-0 font-semibold tabular-nums">{taka(r.total)}</b></p>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted" aria-hidden><div className="h-full rounded-full bg-primary" style={{ width: `${(r.total / rows[0].total) * 100}%` }} /></div>
          </li>
        ))}
        {rest > 0 && <li className="flex justify-between gap-3 text-muted-foreground"><span>বাকি {num(rows.length - SHOWN)}টি</span><span className="tabular-nums">{taka(rest)}</span></li>}
      </ul>
    </div>
  );
}
