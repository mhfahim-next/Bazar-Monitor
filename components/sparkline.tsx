"use client";

import { Area, ComposedChart, Line, XAxis, YAxis } from "recharts";
import { type ChartConfig, ChartContainer } from "@/components/ui/chart";
import { dayNumber } from "@/lib/format";
import type { ChartDay } from "@/lib/types";

const CONFIG = { range: { color: "var(--chart-2)" } } satisfies ChartConfig;

/** The shape of the last weeks, without numbers. The card around it says what they are. */
export function Sparkline({ data }: { data: ChartDay[] }) {
  const rows = data.map((d) => ({ t: dayNumber(d.day), range: [d.low, d.high], middle: (d.low + d.high) / 2 }));
  // Room above and below, so that a small change looks small and a steady price sits in the middle.
  const lo = Math.min(...data.map((d) => d.low)), hi = Math.max(...data.map((d) => d.high)), room = hi * 0.08;
  return (
    <ChartContainer config={CONFIG} initialDimension={{ width: 224, height: 48 }} className="pointer-events-none aspect-auto h-12 w-full" aria-hidden>
      <ComposedChart data={rows} margin={{ top: 2, bottom: 2, left: 0, right: 0 }} accessibilityLayer={false}>
        <XAxis dataKey="t" type="number" domain={["dataMin", "dataMax"]} hide />
        <YAxis domain={[lo - room, hi + room]} hide />
        <Area dataKey="range" type="monotone" fill="var(--color-range)" fillOpacity={0.14} stroke="none" isAnimationActive={false} />
        <Line dataKey="middle" type="monotone" stroke="var(--color-range)" strokeWidth={2} dot={false} isAnimationActive={false} />
      </ComposedChart>
    </ChartContainer>
  );
}
