import { CircleAlertIcon, TriangleAlertIcon } from "lucide-react";
import { bnDigits, num, relativeDay } from "@/lib/format";
import type { AdminOrigin, District, Sign } from "@/lib/types";
import { cn } from "@/lib/utils";

const countries = new Intl.DisplayNames(["bn"], { type: "region" });
export const countryName = (code: string) => { try { return countries.of(code) ?? code; } catch { return code; } };
export const DEVICES: Record<string, string> = { mobile: "ফোন", tablet: "ট্যাব", desktop: "কম্পিউটার" };

// How the lists of internet addresses spell some of the cities.
const SPELLED: Record<string, string> = {
  chittagong: "chattogram", comilla: "cumilla", barisal: "barishal", jessore: "jashore", bogra: "bogura", netrakona: "netrokona",
  jhenida: "jhenaidah", "maulvi bazar": "moulvibazar", "maulavi bazar": "moulvibazar", nawabganj: "chapainawabganj",
};
/** The Bangla name when the city is a district's own town, else the name as it came. */
export function cityName(city: string, districts: District[]) {
  const plain = (s: string) => s.toLowerCase().replace(/[^a-z ]/g, "");
  const wanted = (SPELLED[plain(city)] ?? plain(city)).replace(/ /g, "");
  return districts.find((d) => plain(d.name_en).replace(/ /g, "") === wanted)?.name_bn ?? city;
}

/** Where the connection says the price came from, or null when that is not known. */
export function sentFrom(r: AdminOrigin, districts: District[]) {
  if (!r.country) return null;
  if (r.country !== "BD") return [r.city, countryName(r.country)].filter(Boolean).join(", ");
  const city = r.city && cityName(r.city, districts);
  return [city, r.region_bn !== city && r.region_bn && `${r.region_bn} বিভাগ`].filter(Boolean).join(", ") || "বাংলাদেশ";
}

const SIGNS: Record<Sign, { strong?: boolean; label: string }> = {
  abroad: { strong: true, label: "বিদেশ থেকে দেওয়া" },
  price: { strong: true, label: "দাম অস্বাভাবিক" },
  districts: { strong: true, label: "একই দিনে ৩ বা তার বেশি জেলার দাম" },
  accounts: { strong: true, label: "একই জায়গা থেকে কয়েকটা অ্যাকাউন্ট" },
  far: { label: "অন্য বিভাগ থেকে দেওয়া" },
  far_dhaka: { label: "ঢাকার সংযোগ, মোবাইল ডেটাও হতে পারে" },
  burst: { label: "১০ মিনিটে ১৫টার বেশি দাম" },
  flags: { label: "কেউ ভুল বলেছেন" },
  history: { label: "এর আগের দাম বাদ পড়েছে" },
  no_origin: { label: "সাইট থেকে আসেনি মনে হয়" },
};
export const signOf = (s: Sign) => SIGNS[s] ?? { label: s };

export function Signs({ signs }: { signs: Sign[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {signs.map((s) => {
        const { strong, label } = signOf(s);
        const Icon = strong ? TriangleAlertIcon : CircleAlertIcon;
        return (
          <li key={s} className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-medium", strong ? "bg-rise-soft text-rise" : "bg-muted text-foreground")}>
            <Icon className="size-3.5 shrink-0" aria-hidden />{label}
          </li>
        );
      })}
    </ul>
  );
}

/** "রাত ৯টা" and the like need the part of the day in front of the hour. */
export const partOfDay = (h: number) => h < 4 ? "রাত" : h < 6 ? "ভোর" : h < 12 ? "সকাল" : h < 16 ? "দুপুর" : h < 18 ? "বিকাল" : h < 20 ? "সন্ধ্যা" : "রাত";
export function sentAt(r: AdminOrigin, today: string) {
  const dhaka = new Date(Date.parse(r.sent_at) + 6 * 3600000), h = dhaka.getUTCHours();
  return `${relativeDay(dhaka.toISOString().slice(0, 10), today)} ${partOfDay(h)} ${bnDigits(h % 12 || 12)}:${bnDigits(String(dhaka.getUTCMinutes()).padStart(2, "0"))}`;
}
export const senderName = (r: AdminOrigin) => r.sender && `প্রেরক ${r.sender}, মোট ${num(r.sender_reports)}টি দাম দিয়েছেন`;
