"use client";

import { MapPinIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  Combobox, ComboboxCollection, ComboboxContent, ComboboxEmpty, ComboboxGroup, ComboboxInput, ComboboxItem,
  ComboboxLabel, ComboboxList, ComboboxTrigger,
} from "@/components/ui/combobox";
import { DISTRICT_COOKIE } from "@/lib/config";
import { searchKey } from "@/lib/format";
import type { District } from "@/lib/types";
import { cn } from "@/lib/utils";

const ALL: District = { id: "all", name_bn: "সারা দেশ", name_en: "all Bangladesh", division_bn: "" };

/** Searchable in Bangla and English, because 64 districts are too many to scroll through. */
export function DistrictCombobox({ districts, value, onChange, withAll, placeholder = "জেলা বেছে নিন", className, id }: {
  districts: District[]; value: string | null; onChange: (id: string) => void;
  withAll?: boolean; placeholder?: string; className?: string; id?: string;
}) {
  const groups = useMemo(() => {
    const divisions = [...new Set(districts.map((d) => d.division_bn))];
    return [
      ...(withAll ? [{ value: "", items: [ALL] }] : []),
      ...divisions.map((v) => ({ value: v, items: districts.filter((d) => d.division_bn === v) })),
    ];
  }, [districts, withAll]);
  const selected = value === "all" ? ALL : (districts.find((d) => d.id === value) ?? null);
  return (
    <Combobox
      items={groups} value={selected} onValueChange={(d: District | null) => d && onChange(d.id)}
      itemToStringLabel={(d: District) => d.name_bn} isItemEqualToValue={(a: District, b: District) => a.id === b.id}
      filter={(d: District, q: string) => searchKey(`${d.name_bn}|${d.name_en}`).includes(searchKey(q))}
    >
      <ComboboxTrigger render={<Button id={id} type="button" variant="outline" className={cn("justify-between border-input bg-card", className)} />}>
        <span className="flex items-center gap-2">
          <MapPinIcon className="text-primary" aria-hidden />
          <span className="sr-only">জেলা: </span>
          {selected?.name_bn ?? <span className="font-normal text-muted-foreground">{placeholder}</span>}
        </span>
      </ComboboxTrigger>
      <ComboboxContent className="min-w-64">
        <ComboboxInput showTrigger={false} placeholder="জেলার নাম লিখুন" aria-label="জেলা খুঁজুন" />
        <ComboboxEmpty>এই নামে জেলা পাওয়া যায়নি।</ComboboxEmpty>
        <ComboboxList>
          {(g: { value: string; items: District[] }) => (
            <ComboboxGroup key={g.value} items={g.items}>
              {g.value && <ComboboxLabel>{g.value} বিভাগ</ComboboxLabel>}
              <ComboboxCollection>
                {(d: District) => <ComboboxItem key={d.id} value={d}>{d.name_bn}</ComboboxItem>}
              </ComboboxCollection>
            </ComboboxGroup>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}

export const rememberDistrict = (id: string) => {
  document.cookie = `${DISTRICT_COOKIE}=${id}; path=/; max-age=31536000; samesite=lax`;
};

/** The page-level filter: picking a district reloads the page's numbers for it. */
export function DistrictSelect({ districts, value }: { districts: District[]; value: string | null }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  return (
    <DistrictCombobox
      districts={districts} value={value ?? "all"} withAll className={cn("min-w-40", pending && "opacity-60")}
      onChange={(id) => {
        rememberDistrict(id);
        const next = new URLSearchParams(params);
        next.set("district", id);
        start(() => router.push(`${pathname}?${next}`, { scroll: false }));
      }}
    />
  );
}
