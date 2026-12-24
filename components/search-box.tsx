import { SearchIcon } from "lucide-react";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { searchKey } from "@/lib/format";
import type { Product } from "@/lib/types";

export const matchProducts = (products: Product[], query: string, category: string) => {
  const q = searchKey(query);
  return products.filter((p) =>
    (category === "all" || p.category_id === category) && (!q || searchKey(`${p.name_bn}|${p.name_en}|${p.id}`).includes(q)));
};

export function SearchBox({ value, onChange, onEnter }: { value: string; onChange: (v: string) => void; onEnter?: () => void }) {
  return (
    <InputGroup>
      <InputGroupAddon><SearchIcon className="size-5" aria-hidden /></InputGroupAddon>
      <InputGroupInput type="search" value={value} onChange={(e) => onChange(e.target.value)}
        placeholder="পণ্য খুঁজুন, যেমন আলু" aria-label="পণ্য খুঁজুন"
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onEnter?.(); } }} />
    </InputGroup>
  );
}
