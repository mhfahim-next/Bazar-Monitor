import { CircleCheckIcon, SparklesIcon, TrendingDownIcon, TrendingUpIcon } from "lucide-react";
import { QuickLink } from "@/components/quick-link";
import { type Deal, verdict } from "@/lib/deal";
import { FIXED, dayLabel, num, taka, takaRange } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Source } from "./source-dot";

const THAN = { buyers: "অন্য ক্রেতাদের", official: "সরকারি দামের" };

/** Right after a price is given: did they pay more or less than others? */
export function DealCard({ name, deal }: { name: string; deal: Deal }) {
  const v = verdict(deal), { paid, quantity, unit, buyers, official, first } = deal;
  const [Icon, color] = !v || !v.off ? [CircleCheckIcon, "bg-secondary text-secondary-foreground"] as const
    : v.off > 0 ? [TrendingUpIcon, "bg-rise-soft text-rise"] as const : [TrendingDownIcon, "bg-fall-soft text-fall"] as const;
  const place = (here: boolean) => (here ? deal.district : "সারা দেশে");
  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-xs">
      <div className={cn("flex gap-3 p-4", color)}>
        <Icon className="mt-0.5 size-6 shrink-0" aria-hidden />
        <div>
          <p className="text-sm font-medium">জমা হয়েছে: {name}, প্রতি {unit} {taka(paid)}</p>
          <p className="text-xl leading-snug font-bold">
            {!v ? "তুলনা করার মতো দাম এখনো নেই" : !v.off ? (v.than === "buyers" ? "অন্যদের মতো দামেই কিনেছেন" : "সরকারি দামের মধ্যেই কিনেছেন")
              : `${THAN[v.than]} চেয়ে প্রতি ${unit} ${taka(Math.abs(v.off))} ${v.off > 0 ? "বেশি পড়েছে" : "কমে কিনেছেন"}`}
          </p>
          {!!v?.off && quantity > 1 && <p>{num(quantity, 2)} {unit} কিনে মোট {taka(Math.abs(v.off) * quantity)} {v.off > 0 ? "বেশি" : "কম"}।</p>}
        </div>
      </div>
      {(buyers || official || first) && (
        <ul className="grid gap-2.5 p-4">
          {buyers && <Line label={`${place(buyers.here)}, অন্য ক্রেতারা`} note={`আগে-পরের ৭ দিনের ${num(buyers.reports)}টি দামের মাঝামাঝি`}>{taka(buyers.median)}</Line>}
          {official && <Line official label={`${place(official.here)}, সরকারি দাম`} note={`কৃষি বিপণন অধিদপ্তর, ${dayLabel(official.on_date)}${official.fixed ? `, ${FIXED}` : ""}`}>{takaRange(official.low, official.high)}</Line>}
          {first && <li className="flex items-start gap-2.5"><SparklesIcon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden /><span>{deal.district} জেলায় {name}-এর প্রথম দামটা আপনিই দিলেন।</span></li>}
        </ul>
      )}
      {v?.odd && <p className="px-4 pb-4 font-medium">তফাতটা অনেক। ভুল লিখে থাকলে <QuickLink href="/my" className="underline underline-offset-4">আমার দেওয়া দাম</QuickLink> থেকে মুছে আবার দিন।</p>}
    </div>
  );
}

const Line = ({ official, label, note, children }: { official?: boolean; label: string; note: string; children: React.ReactNode }) => (
  <li className="flex items-start justify-between gap-4">
    <span className="min-w-0"><Source official={official} className="font-medium">{label}</Source><span className="block text-sm text-muted-foreground">{note}</span></span>
    <b className="shrink-0 text-lg tabular-nums">{children}</b>
  </li>
);
