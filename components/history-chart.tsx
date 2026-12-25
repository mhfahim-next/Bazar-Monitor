"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { addDays, dayLabel, dayNumber, num, taka, takaRange } from "@/lib/format";
import type { ChartDay, HistoryDay } from "@/lib/types";
import { Source } from "./source-dot";

const Plot = dynamic(() => import("./history-plot"), { loading: () => <Skeleton className="h-72 w-full rounded-xl" /> });

export type Row = {
  t: number; b?: HistoryDay; o?: ChartDay;
  buyers?: number; buyersRange?: [number, number]; official?: number; officialRange?: [number, number];
};

export const dayOf = (t: number) => dayLabel(addDays("1970-01-01", t));

/** One row a day, for whichever of the two sources has a price on it. */
function merge(buyers: HistoryDay[], official: ChartDay[]) {
  const rows = new Map<number, Row>();
  const at = (day: string) => {
    const t = dayNumber(day);
    if (!rows.has(t)) rows.set(t, { t });
    return rows.get(t)!;
  };
  for (const b of buyers) Object.assign(at(b.day), { b, buyers: b.median, buyersRange: [b.low, b.high] });
  // An official price is a range, so its line only guides the eye through the middle and is never given as a price.
  for (const o of official) Object.assign(at(o.day), { o, official: (o.low + o.high) / 2, officialRange: [o.low, o.high] });
  return [...rows.values()].sort((a, b) => a.t - b.t);
}

function niceTicks(lo: number, hi: number) {
  const raw = (hi - lo || hi * 0.2 || 1) / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  // The same price every day still needs some height, with the line in the middle.
  if (lo === hi) { lo -= step; hi += step; }
  const from = Math.max(0, Math.floor(lo / step) * step);
  const ticks = [from];
  while (ticks[ticks.length - 1] < hi) ticks.push(ticks[ticks.length - 1] + step);
  return ticks;
}

/** Buyers' and official prices on one scale. Both must be for the same unit. */
export function HistoryChart({ buyers = [], official = [], unit }: { buyers?: HistoryDay[]; official?: ChartDay[]; unit: string }) {
  const rows = merge(buyers, official);
  if (rows.length < 2) {
    const [only] = rows;
    return (
      <p className="py-8 text-center text-muted-foreground">
        {only
          ? `শুধু ${dayOf(only.t)} তারিখের দাম আছে (${only.b ? taka(only.b.median) : takaRange(only.o!.low, only.o!.high)}/${unit})। `
          : "এই সময়ের কোনো দাম নেই। "}
        আরও দাম এলে এখানে ওঠানামা দেখা যাবে।
      </p>
    );
  }
  const all = [...buyers, ...official];
  const ticks = niceTicks(Math.min(...all.map((d) => d.low)), Math.max(...all.map((d) => d.high)));
  const from = rows[0].t, span = rows[rows.length - 1].t - from;
  const steps = Math.min(4, span);
  const days = Array.from({ length: steps + 1 }, (_, i) => from + Math.round((i * span) / steps));

  return (
    <figure className="min-w-0" aria-label={`দামের চার্ট, ${dayOf(from)} থেকে ${dayOf(from + span)}। দিন ধরে দাম নিচের তালিকায় আছে।`}>
      <figcaption className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
        {buyers.length > 0 && <Source>ক্রেতাদের দাম: মাঝামাঝি</Source>}
        {official.length > 0 && <Source official>সরকারি দাম: কম থেকে বেশি</Source>}
      </figcaption>
      <Plot rows={rows} ticks={ticks} days={days} buyers={buyers.length} official={official.length} />
      <details className="mt-2">
        <summary className="w-fit py-2.5 text-[15px] font-medium text-primary">দিন ধরে তালিকা</summary>
        <div className="max-h-80 overflow-auto">
          <Table className="text-[15px] tabular-nums">
            <TableHeader>
              <TableRow>
                <TableHead className="pl-0">তারিখ</TableHead>
                {buyers.length > 0 && <TableHead className="text-right">ক্রেতাদের</TableHead>}
                {official.length > 0 && <TableHead className="pr-0 text-right">সরকারি</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...rows].reverse().map(({ t, b, o }) => (
                <TableRow key={t}>
                  <TableCell className="pl-0">{dayOf(t)}</TableCell>
                  {buyers.length > 0 && <TableCell className="text-right">{b ? <>{taka(b.median)} <span className="text-sm text-muted-foreground">{num(b.reports)}টি দাম</span></> : "–"}</TableCell>}
                  {official.length > 0 && <TableCell className="pr-0 text-right">{o ? takaRange(o.low, o.high) : "–"}</TableCell>}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </details>
    </figure>
  );
}
