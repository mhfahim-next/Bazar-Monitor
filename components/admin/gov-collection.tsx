import { bnDigits, dayLabel, num } from "@/lib/format";
import type { GovStatus } from "@/lib/types";

const when = new Intl.DateTimeFormat("bn-BD", { timeZone: "Asia/Dhaka", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });

/** Is the database still collecting the Department of Agricultural Marketing's prices by itself? */
export function GovCollection({ status: s }: { status?: GovStatus }) {
  return (
    <section className="grid gap-1 rounded-2xl bg-card shadow-xs border p-4">
      <h2 className="text-lg font-bold">কৃষি বিপণন অধিদপ্তরের দাম, নিজে থেকে আসে</h2>
      {!s ? (
        <p>এখনো চালু হয়নি। Supabase-এর SQL Editor-এ <code className="text-sm wrap-anywhere">supabase/migrations/20261225000002_gov_prices.sql</code> ফাইলটা একবার চালান।</p>
      ) : (
        <>
          <p>{s.days ? `${num(s.days)} দিনের দাম জমা আছে, ${dayLabel(s.first_day!)} ${bnDigits(s.first_day!.slice(0, 4))} থেকে ${dayLabel(s.last_day!)} পর্যন্ত।` : "এখনো কোনো দাম জমা হয়নি।"}</p>
          <p className="text-muted-foreground">
            {s.ran_at ? `শেষবার চলেছে ${when.format(new Date(s.ran_at))}।` : "প্রথমবার চলবে কয়েক মিনিটের মধ্যে।"}
            {s.waiting > 65 && ` পুরোনো দাম আনা চলছে, বাকি ${num(s.waiting)}টি তালিকা।`}
          </p>
          {s.error && <p className="text-destructive">শেষবার সব আনা যায়নি, আবার চেষ্টা হবে। <span className="text-sm wrap-anywhere">{s.error}</span></p>}
        </>
      )}
    </section>
  );
}
