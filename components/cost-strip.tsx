import { ArrowRightIcon, WalletIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { num, taka } from "@/lib/format";
import { householdCost } from "@/lib/gov";
import { FAMILY, sumUp } from "@/lib/household";
import { CostChange } from "./cost-change";
import { QuickLink } from "./quick-link";

/** The monthly bill in one line, on the way to its page. */
export async function CostStrip({ district }: { district: string | null }) {
  const cost = await householdCost(district);
  if (!cost) return null;
  const { now, month } = sumUp(cost, FAMILY);
  return (
    <section aria-label="মাসের বাজার খরচ" className="group relative flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl border bg-card p-4 shadow-xs transition-colors hover:border-primary/40 sm:px-6 sm:py-5">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary text-primary"><WalletIcon className="size-5.5" aria-hidden /></span>
      <div className="min-w-0 flex-1 max-sm:basis-[calc(100%-6.5rem)] max-sm:pr-6">
        <h2 className="text-muted-foreground"><QuickLink href={`/cost?district=${district ?? "all"}`} className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-3 focus-visible:after:ring-ring/40">{num(FAMILY)} জনের সংসারে মাসের বাজার খরচ</QuickLink></h2>
        <p className="text-3xl leading-tight font-bold tabular-nums">{taka(now)}</p>
      </div>
      <CostChange diff={month} than="গত মাসের চেয়ে" />
      <ArrowRightIcon className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 max-sm:absolute max-sm:top-7 max-sm:right-4" aria-hidden />
    </section>
  );
}

export const CostStripLoading = () => <Skeleton className="h-36 rounded-2xl sm:h-24" />;
