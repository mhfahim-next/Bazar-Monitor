"use client";

import { Share2Icon } from "lucide-react";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { drawCost } from "@/lib/cost-picture";
import { monthLabel, num, taka } from "@/lib/format";
import { type Cost, type Sum, movers } from "@/lib/household";
import { useLeave } from "@/lib/use-leave";
import { SharePreview } from "./share-button";

type Props = { cost: Cost; sum: Sum; people: number; place: { id: string | null; name: string }; own: boolean; names: Map<string, string> };

export function CostShare(props: Props) {
  const [open, setOpen] = useState(false);
  useLeave(() => setOpen(false));
  return (
    <>
      <Button type="button" size="lg" onClick={() => setOpen(true)}><Share2Icon aria-hidden />ছবি করে শেয়ার করুন</Button>
      <Dialog title="মাসের খরচটা শেয়ার করুন" open={open} onOpenChange={setOpen}>{open && <Preview {...props} />}</Dialog>
    </>
  );
}

function Preview({ cost, sum, people, place, own, names }: Props) {
  // Fixed when the box opens: the picture has to stay the same while it is shown.
  const [bill] = useState(() => ({
    month: monthLabel(cost.months.at(-1)!), place: place.name, people, own, now: sum.now, diff: sum.month, year: sum.year,
    moved: movers(sum, 4).map((l) => ({ name: names.get(l.product) ?? "", diff: l.diff })),
  }));
  const make = useCallback(() => drawCost(bill), [bill]);
  // The link opens the usual list: a person's own amounts stay on their device.
  return <SharePreview make={make} path={`/cost?district=${place.id ?? "all"}&people=${people}`} file="masher-bazar-khoroch.png"
    text={`${bill.place}, ${bill.month}: ${num(people)} জনের সংসারে মাসের বাজার খরচ প্রায় ${taka(bill.now)}`} />;
}
