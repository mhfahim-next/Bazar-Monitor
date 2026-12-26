import { TrendingDownIcon, TrendingUpIcon } from "lucide-react";
import { taka } from "@/lib/format";
import { cn } from "@/lib/utils";

/** So many taka more or less. As with prices, more is red. */
export function CostChange({ diff, than }: { diff: number; than?: string }) {
  const up = diff > 0, Icon = up ? TrendingUpIcon : TrendingDownIcon;
  if (Math.abs(diff) < 1) return <span className="inline-flex min-h-7 items-center rounded-full bg-muted px-3 text-muted-foreground">{than ? `${than} প্রায় একই` : "প্রায় একই"}</span>;
  return (
    <span className={cn("inline-flex min-h-7 items-center gap-1.5 rounded-full px-3 py-0.5 text-[15px] font-medium", up ? "bg-rise-soft text-rise" : "bg-fall-soft text-fall")}>
      <Icon className="size-4 shrink-0" aria-hidden />{than} {taka(Math.abs(diff))} {up ? "বেশি" : "কম"}
    </span>
  );
}
