"use client";

import { useCallback, useState } from "react";
import { reportsAction, reviewAction } from "@/app/admin/actions";
import { ErrorNote } from "@/components/captcha-box";
import { ProductIcon } from "@/components/product-icon";
import { placeOf } from "@/components/recent-list";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { num, relativeDay, taka } from "@/lib/format";
import type { AdminReport, District, Product } from "@/lib/types";
import { useList } from "./use-list";

const KINDS = [["flagged", "ভুল জানানো"], ["odd", "অস্বাভাবিক"], ["hidden", "বাদ দেওয়া"], ["all", "সব"]] as const;
const EMPTY: Record<string, string> = {
  flagged: "কেউ কোনো দাম ভুল জানায়নি।", odd: "স্বাভাবিকের দ্বিগুণের বেশি বা অর্ধেকের কম কোনো দাম নেই।",
  hidden: "কোনো দাম বাদ দেওয়া নেই।", all: "এখনো কেউ দাম দেয়নি।",
};

export function Reports({ products, districts, today, onLost }: {
  products: Product[]; districts: District[]; today: string; onLost: () => void;
}) {
  const [kind, setKind] = useState("flagged");
  return (
    <div className="grid gap-4">
      <ToggleGroup aria-label="কোন দামগুলো" className="flex-wrap rounded-xl bg-muted p-1" value={[kind]} onValueChange={(v: string[]) => v[0] && setKind(v[0])}>
        {KINDS.map(([id, name]) => <ToggleGroupItem key={id} value={id}>{name}</ToggleGroupItem>)}
      </ToggleGroup>
      <Rows key={kind} kind={kind} products={products} districts={districts} today={today} onLost={onLost} />
    </div>
  );
}

function Rows({ kind, products, districts, today, onLost }: {
  kind: string; products: Product[]; districts: District[]; today: string; onLost: () => void;
}) {
  const load = useCallback(() => reportsAction(kind), [kind]);
  const { rows, setRows, error, run } = useList<AdminReport>(load, onLost);
  const review = async (r: AdminReport, hide: boolean) => {
    if (!(await run(reviewAction(r.id, hide)))) return;
    setRows((all) => kind === "all" ? all!.map((x) => x.id === r.id ? { ...x, hidden: hide } : x) : all!.filter((x) => x.id !== r.id));
  };
  if (!rows) return error ? <ErrorNote>{error}</ErrorNote> : <p className="text-muted-foreground" role="status">আনা হচ্ছে…</p>;
  return (
    <>
      <ErrorNote>{error}</ErrorNote>
      {!rows.length && <p className="rounded-2xl bg-card shadow-xs border px-6 py-10 text-center">{EMPTY[kind]}</p>}
      <ul className="grid gap-2.5">
        {rows.map((r) => {
          const p = products.find((x) => x.id === r.product_id);
          return (
            <li key={r.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-card shadow-xs border p-3">
              {p && <ProductIcon id={p.picture} category={p.category_id} />}
              <div className="min-w-48 flex-1 wrap-anywhere">
                <p className="text-lg leading-tight font-semibold">{p?.name_bn ?? r.product_id} <b className="tabular-nums">{taka(r.unit_price)}</b><span className="text-sm font-normal text-muted-foreground">/{r.unit_bn}</span></p>
                <p className="text-sm text-muted-foreground">{r.kind_bn && `${r.kind_bn} · `}{placeOf(r, districts)} · {relativeDay(r.bought_on, today)} · {num(r.quantity, 3)} {r.unit_bn}, মোট {taka(r.total_price)}</p>
                <p className="text-sm">
                  {r.usual !== null && <>সাধারণত {taka(r.usual)}। </>}
                  {r.flags > 0 && <b className="text-destructive">{num(r.flags)} জন ভুল বলেছেন। </b>}
                  {r.hidden && <b>এখন বাদ দেওয়া আছে।</b>}
                </p>
              </div>
              <div className="flex gap-2">
                {(kind !== "all" || r.hidden) && <Button size="sm" variant="secondary" onClick={() => review(r, false)}>{r.hidden ? "ফিরিয়ে আনুন" : "ঠিক আছে"}</Button>}
                {!r.hidden && <Button size="sm" variant="destructive" onClick={() => review(r, true)}>বাদ দিন</Button>}
                {r.hidden && kind === "flagged" && <Button size="sm" variant="destructive" onClick={() => review(r, true)}>বাদই থাক</Button>}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
