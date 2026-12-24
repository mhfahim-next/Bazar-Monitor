"use client";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { Product } from "@/lib/types";
import { ProductIcon } from "./product-icon";

export const categoriesOf = (products: Product[]) =>
  [...new Map(products.map((p) => [p.category_id, { id: p.category_id, name: p.category_bn }])).values()];

// The most recognisable picture for each kind.
const FACE: Record<string, string> = {
  sobji: "begun", mach: "ilish", mangsho: "broiler", "dim-dudh": "dim", mosla: "peyaj", mudi: "miniket", fol: "am",
};

export function CategoryFilter({ products, value, onChange }: {
  products: Product[]; value: string; onChange: (id: string) => void;
}) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 py-1 [scrollbar-width:none] md:overflow-visible">
      <ToggleGroup aria-label="ধরন" variant="outline" className="md:flex-wrap" value={[value]} onValueChange={(v: string[]) => onChange(v[0] ?? "all")}>
        <ToggleGroupItem value="all">সব</ToggleGroupItem>
        {categoriesOf(products).map((c) => (
          <ToggleGroupItem key={c.id} value={c.id} className="gap-2 pl-1.5">
            <ProductIcon id={FACE[c.id]} category={c.id} className="size-8 rounded-lg" />{c.name}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
