"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FIXED, addDays, dateLabel, dayNumber, num, taka, takaRange } from "@/lib/format";
import type { ChartDay, HistoryDay } from "@/lib/types";
import { Source } from "./source-dot";

const Plot = dynamic(() => import("./history-plot"), { loading: () => <Skeleton className="h-72 w-full rounded-xl" /> });

export type Row = {
  t: number; b?: HistoryDay; o?: ChartDay;
  buyers?: number; buyersRange?: [number, number]; official?: number; officialRange?: [number, number];
};

export const isoOf = (t: number) => addDays("1970-01-01", t);
export const dayOf = (t: number) => dateLabel(isoOf(t));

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

export function niceTicks(lo: number, hi: number) {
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

/** Longer than this, and the axis names months instead of days. */
export const LONG = 180;

/** At most five days, evenly spread. Over a long time these are the first days of at most four months. */
function dayTicks(from: number, span: number) {
  if (span <= LONG) {
    const steps = Math.min(4, span);
    return Array.from({ length: steps + 1 }, (_, i) => from + Math.round((i * span) / steps));
  }
  const [year, month] = isoOf(from - 1).split("-").map(Number);
  const firsts: number[] = [];
  for (let m = month; ; m++) {
    const t = Date.UTC(year, m) / 86400000;
    if (t > from + span) break;
    firsts.push(t);
  }
  const step = Math.ceil(firsts.length / 4);
  // Counted back from the newest month.
  return firsts.filter((_, i) => (firsts.length - 1 - i) % step === 0);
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
  const days = dayTicks(from, span);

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
                  {official.length > 0 && <TableCell className="pr-0 text-right">{o ? <>{takaRange(o.low, o.high)}{o.fixed && <span className="text-sm text-muted-foreground"> {FIXED}</span>}</> : "–"}</TableCell>}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </details>
    </figure>
  );
}
