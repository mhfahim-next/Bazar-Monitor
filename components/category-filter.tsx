"use client";

import { LayoutGridIcon } from "lucide-react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { num } from "@/lib/format";
import type { Product } from "@/lib/types";
import { ProductIcon } from "./product-icon";

export const categoriesOf = (products: Product[]) =>
  [...new Map(products.map((p) => [p.category_id, { id: p.category_id, name: p.category_bn }])).values()];

// The most recognisable picture for each kind.
const FACE: Record<string, string> = {
  sobji: "begun", mach: "ilish", mangsho: "broiler", "dim-dudh": "dim", mosla: "peyaj", mudi: "miniket", fol: "am",
};

type Props = { products: Product[]; value: string; onChange: (id: string) => void };

const TILE = "h-auto min-h-16 w-full justify-start gap-3 rounded-2xl px-3 py-2.5 text-[17px] font-semibold shadow-xs hover:border-primary/30 hover:shadow-md aria-pressed:border-primary aria-pressed:bg-secondary aria-pressed:text-secondary-foreground";

/** The same choice with room to spare: a card for each kind, with how many goods it has. */
export function CategoryCards({ products, value, onChange }: Props) {
  const count = (n: number) => <span className="ml-auto rounded-full bg-muted px-2.5 py-0.5 text-sm font-medium text-muted-foreground tabular-nums">{num(n)}</span>;
  return (
    <ToggleGroup aria-label="ধরন" variant="outline" spacing={3} className="grid w-full grid-cols-2 lg:grid-cols-4" value={[value]} onValueChange={(v: string[]) => onChange(v[0] ?? "all")}>
      <ToggleGroupItem value="all" className={TILE}>
        <span className="grid size-10 place-items-center rounded-xl bg-secondary text-primary"><LayoutGridIcon className="size-5" aria-hidden /></span>সব পণ্য{count(products.length)}
      </ToggleGroupItem>
      {categoriesOf(products).map((c) => (
        <ToggleGroupItem key={c.id} value={c.id} className={TILE}>
          <ProductIcon id={FACE[c.id]} category={c.id} className="size-10" />{c.name}{count(products.filter((p) => p.category_id === c.id).length)}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

export function CategoryFilter({ products, value, onChange }: Props) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 py-1 [scrollbar-width:none] md:overflow-visible">
      <ToggleGroup aria-label="ধরন" variant="outline" spacing={1.5} className="md:flex-wrap" value={[value]} onValueChange={(v: string[]) => onChange(v[0] ?? "all")}>
        <ToggleGroupItem value="all" className="h-10 rounded-full text-[15px]">সব</ToggleGroupItem>
        {categoriesOf(products).map((c) => (
          <ToggleGroupItem key={c.id} value={c.id} className="h-10 gap-1.5 rounded-full pr-3 pl-1.5 text-[15px]">
            <ProductIcon id={FACE[c.id]} category={c.id} className="size-7 rounded-full" />{c.name}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
