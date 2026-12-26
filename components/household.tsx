"use client";

import { MinusIcon, PlusIcon, RotateCcwIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Panel } from "@/components/panel";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { monthLabel, num, taka } from "@/lib/format";
import { type Cost, FAMILY, type Line, SIZES, movers, sumUp } from "@/lib/household";
import { useHousehold } from "@/lib/stored";
import type { Product } from "@/lib/types";
import { quantityLabel, stepsFor } from "@/lib/units";
import { CostChange } from "./cost-change";
import { CostShare } from "./cost-share";
import { ProductIcon } from "./product-icon";
import { QuickLink } from "./quick-link";

const Plot = dynamic(() => import("./cost-plot"), { loading: () => <Skeleton className="h-64 w-full rounded-xl" /> });

type Props = { cost: Cost; products: Product[]; place: { id: string | null; name: string }; people: number };

export function Household({ cost, products, place, people: first }: Props) {
  const [people, setPeople] = useState(first);
  const [stored, setOwn] = useHousehold();
  const own = stored ?? [];
  const sum = sumUp(cost, people, own);
  const now = cost.months.at(-1)!, name = new Map(products.map((p) => [p.id, p.name_bn]));
  const moved = movers(sum), used = sum.lines.filter((l) => l.qty > 0), spare = sum.lines.filter((l) => !l.qty);
  const missing = place.id ? used.filter((l) => l.country) : [];

  const size = (n: number) => {
    setPeople(n);
    // So that the link in the address bar is the one that is shared.
    const url = new URL(location.href);
    url.searchParams.set("people", String(n));
    history.replaceState(null, "", url);
  };
  // Kept for FAMILY people, so that another size scales what the person chose.
  const set = (id: string, qty: number) => setOwn((old) => [...old.filter((o) => o.id !== id), { id, qty: qty * FAMILY / people }]);

  return (
    <div className="grid gap-5">
      <section aria-label="মোট খরচ" className="grid gap-4 rounded-2xl border bg-card p-5 shadow-xs sm:p-7">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span id="people" className="text-muted-foreground">কয়জনের সংসার</span>
          <ToggleGroup aria-labelledby="people" variant="outline" value={[String(people)]} onValueChange={(v: string[]) => v[0] && size(Number(v[0]))}>
            {SIZES.map((n) => <ToggleGroupItem key={n} value={String(n)} aria-label={`${num(n)} জন`} className="min-w-11">{num(n)}</ToggleGroupItem>)}
          </ToggleGroup>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div aria-live="polite" aria-atomic>
            <p className="text-muted-foreground">{monthLabel(now)}{cost.until.startsWith(now) && `, ${num(Number(cost.until.slice(8)))} তারিখ পর্যন্ত`}{own.length > 0 && " · নিজের ফর্দ"}</p>
            <p className="text-6xl leading-tight font-extrabold tabular-nums sm:text-7xl">{taka(sum.now)}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <CostChange diff={sum.month} than="গত মাসের চেয়ে" />
              {sum.year !== null && <CostChange diff={sum.year} than={`গত বছরের ${monthLabel(now).split(" ")[0]} মাসের চেয়ে`} />}
            </div>
          </div>
          <CostShare cost={cost} sum={sum} people={people} place={place} own={own.length > 0} names={name} />
        </div>
        {missing.length > 0 && (
          <p className="rounded-xl bg-muted/60 px-3.5 py-2.5 text-[15px]">
            {place.name} জেলায় {num(missing.length)}টি জিনিসের সরকারি দাম নিয়মিত প্রকাশ হয়নি: {missing.map((l) => name.get(l.product)).join(", ")}। {missing.length > 1 ? "এগুলোর" : "এটার"} সারা দেশের গড় দাম ধরা হয়েছে।
          </p>
        )}
      </section>

      <Panel title="কোন মাসে কত লেগেছে" hint="একই ফর্দ, শুধু দাম বদলেছে।">
        <Plot months={cost.months} totals={sum.totals} />
        <details className="mt-2">
          <summary className="w-fit py-2.5 text-[15px] font-medium text-primary">মাস ধরে তালিকা</summary>
          <ul className="max-w-sm divide-y tabular-nums">
            {cost.months.map((m, i) => <li key={m} className="flex justify-between gap-4 py-2"><span>{monthLabel(m)}</span><b className="font-semibold">{taka(sum.totals[i])}</b></li>).reverse()}
          </ul>
        </details>
      </Panel>

      <div className="grid items-start gap-5 md:grid-cols-2">
        <Panel title="টাকা কোথায় যায়">
          <ul className="grid gap-3.5">
            {sum.groups.map((g) => (
              <li key={g.name}>
                <p className="flex justify-between gap-4"><span>{g.name}</span><b className="font-semibold tabular-nums">{taka(g.cost)}</b></p>
                <div className="mt-1.5 h-2 rounded-full bg-chart-2" style={{ width: `${(g.cost / sum.groups[0].cost) * 100}%` }} aria-hidden />
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="এ মাসে কী বাড়াল, কী কমাল" hint="গত মাসের তুলনায়, এই ফর্দের খরচে।">
          {moved.length ? (
            <ul className="divide-y">
              {moved.map((l) => (
                <li key={l.product} className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                  <QuickLink href={`/product/${l.product}?district=${place.id ?? "all"}`} className="underline-offset-4 hover:underline">{name.get(l.product)}</QuickLink>
                  <CostChange diff={l.diff} />
                </li>
              ))}
            </ul>
          ) : <p className="text-muted-foreground">দাম প্রায় একই আছে।</p>}
        </Panel>
      </div>

      <Panel title="ফর্দে কী আছে" hint={`${num(people)} জনের এক মাসের জন্য। কমিয়ে বা বাড়িয়ে নিজের মতো করে নিন।`}
        action={own.length > 0 && <Button type="button" variant="ghost" size="sm" className="text-primary" onClick={() => setOwn(() => [])}><RotateCcwIcon aria-hidden />আগের ফর্দ</Button>}>
        <ul className="grid gap-x-10 md:grid-cols-2">
          {used.map((l) => <Item key={l.product} line={l} product={products.find((p) => p.id === l.product)} onChange={(qty) => set(l.product, qty)} />)}
        </ul>
        {spare.length > 0 && (
          <>
            <h3 className="mt-6 mb-2.5 font-medium">আরও যোগ করতে পারেন</h3>
            <ul className="flex flex-wrap gap-2">
              {spare.map((l) => {
                const p = products.find((x) => x.id === l.product);
                return p && (
                  <li key={l.product}>
                    <button type="button" onClick={() => set(l.product, 1)}
                      className="flex h-11 items-center gap-2 rounded-full border bg-card pr-3 pl-1.5 font-medium outline-none transition-colors hover:border-primary hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/40">
                      <ProductIcon id={p.picture} category={p.category_id} className="size-8 rounded-full" />{p.name_bn}<PlusIcon className="size-4 text-primary" aria-label="যোগ করুন" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </Panel>
    </div>
  );
}

function Item({ line: l, product: p, onChange }: { line: Line; product?: Product; onChange: (qty: number) => void }) {
  if (!p) return null;
  // One step below the smallest amount takes it off the list.
  const steps = [0, ...stepsFor(l.unit, p.category_id), 60, 75, 100];
  const less = steps.filter((s) => s < l.qty).at(-1) ?? 0, more = steps.find((s) => s > l.qty);
  const step = "grid size-10 place-items-center rounded-full outline-none hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/40 disabled:opacity-35";
  return (
    <li className="flex min-w-0 items-center gap-3 border-b py-2.5">
      <ProductIcon id={p.picture} category={p.category_id} className="size-10 rounded-xl max-[359px]:hidden" />
      <div className="min-w-0 flex-1">
        <p className="leading-tight font-semibold">{p.name_bn}</p>
        <p className="text-sm text-muted-foreground" title={l.name}>৳{num(l.prices.at(-1)!, 1)}/{l.unit}{l.country && ", সারা দেশের"}</p>
      </div>
      {/* On a phone the cost goes under the buttons, where there is room for it. */}
      <div className="flex shrink-0 items-center gap-x-3 gap-y-1 max-sm:flex-col max-sm:items-end">
        <div className="flex items-center rounded-full bg-muted p-0.5">
          <button type="button" className={step} aria-label={`${p.name_bn} কমান`} onClick={() => onChange(less)}><MinusIcon className="size-4" aria-hidden /></button>
          <span className="min-w-16 text-center text-[15px] font-semibold tabular-nums" aria-live="polite">{quantityLabel(l.qty, l.unit)}</span>
          <button type="button" className={step} disabled={more === undefined} aria-label={`${p.name_bn} বাড়ান`} onClick={() => more !== undefined && onChange(more)}><PlusIcon className="size-4" aria-hidden /></button>
        </div>
        <b className="text-right font-semibold tabular-nums max-sm:pr-3 sm:w-16">{taka(l.cost)}</b>
      </div>
    </li>
  );
}
