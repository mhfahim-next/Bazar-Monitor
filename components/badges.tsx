"use client";

import { AwardIcon, CalendarCheckIcon, CalendarHeartIcon, FlagIcon, FlameIcon, type LucideIcon, ShoppingBagIcon, SproutIcon, TagsIcon, TrophyIcon } from "lucide-react";
import { useEffect } from "react";
import { BADGES, type Badge, type MyWork, badgesOf, hasBadge } from "@/lib/badges";
import { num } from "@/lib/format";
import { useSeenBadges } from "@/lib/stored";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  first: SproutIcon, pioneer: FlagIcon, ten: TagsIcon, kinds: ShoppingBagIcon, days: CalendarCheckIcon, month: FlameIcon, fifty: TrophyIcon, season: CalendarHeartIcon,
};

/** All badges: the ones this person has, and how far the others are. */
export function Badges({ work }: { work: MyWork }) {
  const [, setSeen] = useSeenBadges();
  const have = badgesOf(work).map((b) => b.id), key = have.join();
  // Seen here, so the next price does not announce them as new.
  useEffect(() => { setSeen(() => key ? key.split(",") : []); }, [key, setSeen]);
  return (
    <section className="rounded-2xl border bg-card p-4 shadow-xs sm:p-5">
      <h2 className="text-lg font-bold">আপনার ব্যাজ <span className="font-normal text-muted-foreground">({num(BADGES.length)}টির মধ্যে {num(have.length)}টি)</span></h2>
      <ul className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">{BADGES.map((b) => <One key={b.id} badge={b} work={work} />)}</ul>
      <p className="mt-3 text-sm text-muted-foreground">যেদিন দাম পাঠান সেই দিন গোনা হয়, দিনে ১০টা পর্যন্ত। কেউ ভুল বলে জানালে সেই দাম যাচাই না হওয়া পর্যন্ত গোনা হয় না।</p>
    </section>
  );
}

function One({ badge: b, work }: { badge: Badge; work: MyWork }) {
  const Icon = ICONS[b.id] ?? AwardIcon, have = hasBadge(b, work), value = Math.min(work[b.of], b.need);
  return (
    <li className={cn("flex flex-col items-center gap-1 rounded-xl p-3 text-center", have ? "bg-secondary text-secondary-foreground" : "bg-muted/60")}>
      <span className={cn("grid size-11 place-items-center rounded-full", have ? "bg-primary text-primary-foreground" : "border border-dashed border-input text-muted-foreground")}><Icon className="size-5.5" aria-hidden /></span>
      <span className="leading-tight font-semibold">{b.name}</span>
      <span className={cn("text-sm leading-tight", !have && "text-muted-foreground")}>{b.what}</span>
      <span className="mt-auto pt-1 text-sm font-medium tabular-nums">{have ? "পেয়েছেন" : `${num(value)}/${num(b.need)}`}</span>
    </li>
  );
}

/** Said once, when a price has just earned it. */
export const NewBadges = ({ badges }: { badges: Badge[] }) => badges.map((b) => {
  const Icon = ICONS[b.id] ?? AwardIcon;
  return (
    <div key={b.id} className="flex items-center gap-3 rounded-2xl bg-secondary p-4 text-secondary-foreground">
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"><Icon className="size-5.5" aria-hidden /></span>
      <p><b className="block text-lg leading-tight">নতুন ব্যাজ: {b.name}</b>{b.what}</p>
    </div>
  );
});
