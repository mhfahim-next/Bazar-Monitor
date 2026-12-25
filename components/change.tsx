import { EqualIcon, TrendingDownIcon, TrendingUpIcon } from "lucide-react";
import { change, num } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Rising prices are bad news for a buyer, so up is red and down is green. Shows nothing when there is no earlier price. */
export function Change({ now, before, long, title }: { now: number | null; before: number | null; long?: boolean; title?: string }) {
  if (!now || !before) return null;
  const pct = change(now, before);
  if (pct === null && long) return <span className="text-muted-foreground">আগের সপ্তাহের মতোই</span>;
  const way = pct === null ? "same" : pct > 0 ? "up" : "down";
  return (
    <span title={title} className={cn("inline-flex h-6 items-center gap-1 rounded-full px-2 text-sm font-medium whitespace-nowrap", LOOK[way].color)}>
      <Trend way={way} />{pct !== null && `${num(Math.abs(pct))}%`}
      {long ? ` ${LOOK[way].word}, আগের সপ্তাহের চেয়ে` : <span className="sr-only">{LOOK[way].word}</span>}
    </span>
  );
}

type Way = "up" | "down" | "same";
const LOOK = {
  up: { Icon: TrendingUpIcon, color: "bg-rise-soft text-rise", word: "বেড়েছে" },
  down: { Icon: TrendingDownIcon, color: "bg-fall-soft text-fall", word: "কমেছে" },
  same: { Icon: EqualIcon, color: "bg-muted text-muted-foreground", word: "প্রায় একই" },
};
function Trend({ way }: { way: Way }) {
  const { Icon } = LOOK[way];
  return <Icon className="size-3.5" aria-hidden />;
}

/** How many went each way. It also explains the arrows in the list below it. */
export function ChangeCount({ way, count }: { way: Way; count: number }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium", LOOK[way].color)}>
      <Trend way={way} />{num(count)}টি {LOOK[way].word}
    </span>
  );
}
