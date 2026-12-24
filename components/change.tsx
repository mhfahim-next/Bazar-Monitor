import { TrendingDownIcon, TrendingUpIcon } from "lucide-react";
import { change, num } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Rising prices are bad news for a buyer, so up is red and down is green. */
export function Change({ now, before, long }: { now: number | null; before: number | null; long?: boolean }) {
  const pct = change(now, before);
  if (pct === null) return long && now && before ? <span className="text-muted-foreground">আগের সপ্তাহের মতোই</span> : null;
  const up = pct > 0;
  const Icon = up ? TrendingUpIcon : TrendingDownIcon;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-sm font-semibold whitespace-nowrap",
      up ? "bg-[#fcebe9] text-[#a8231b]" : "bg-secondary text-secondary-foreground")}>
      <Icon className="size-3.5" aria-hidden />{num(Math.abs(pct))}%
      {long ? (up ? " বেড়েছে, আগের সপ্তাহের চেয়ে" : " কমেছে, আগের সপ্তাহের চেয়ে") : <span className="sr-only">{up ? "বেড়েছে" : "কমেছে"}</span>}
    </span>
  );
}
