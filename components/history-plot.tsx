"use client";

import { Area, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from "recharts";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { num, taka, takaRange } from "@/lib/format";
import { type Row, dayOf } from "./history-chart";
import { Source } from "./source-dot";

const CONFIG = {
  buyers: { label: "ক্রেতাদের", color: "var(--chart-1)" },
  official: { label: "সরকারি", color: "var(--chart-2)" },
} satisfies ChartConfig;

type Props = { rows: Row[]; ticks: number[]; days: number[]; buyers: number; official: number };

/** The drawing itself. In a file of its own because the chart library is large: history-chart.tsx loads it after the rest of the page. */
export default function HistoryPlot({ rows, ticks, days, buyers, official }: Props) {
  const series = [
    { key: "official", count: official },
    { key: "buyers", count: buyers },
  ].filter((s) => s.count) as { key: "buyers" | "official"; count: number }[];

  return (
    <ChartContainer config={CONFIG} initialDimension={{ width: 340, height: 288 }} className="aspect-auto h-72 w-full text-[13px]">
      <ComposedChart data={rows} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="t" type="number" domain={["dataMin", "dataMax"]} ticks={days} tickFormatter={dayOf}
          tick={{ fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} tickMargin={10} minTickGap={24} interval="preserveStartEnd" />
        <YAxis domain={[ticks[0], ticks[ticks.length - 1]]} ticks={ticks} tickFormatter={(v: number) => num(v, 1)}
          tick={{ fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} tickMargin={8} width={16 + 8 * Math.max(...ticks.map((t) => num(t, 1).length))} />
        <ChartTooltip content={
          <ChartTooltipContent className="px-3 py-2 text-sm"
            labelFormatter={(_, payload) => dayOf(payload[0].payload.t)}
            formatter={(_, name, item) => <Reading row={item.payload as Row} official={name === "official"} />} />
        } />
        {series.map(({ key }) => (
          <Area key={`${key}Range`} dataKey={`${key}Range`} type="monotone" fill={`var(--color-${key})`} fillOpacity={0.18}
            stroke="none" connectNulls activeDot={false} tooltipType="none" isAnimationActive={false} />
        ))}
        {series.map(({ key, count }) => (
          <Line key={key} dataKey={key} type="monotone" stroke={`var(--color-${key})`} strokeWidth={2} connectNulls
            // Few points are shown as they are, so nobody reads a line where there were only two prices.
            dot={count <= 12 && { r: 3.5, fill: `var(--color-${key})`, stroke: "var(--card)", strokeWidth: 1.5 }}
            activeDot={{ r: 5, stroke: "var(--card)", strokeWidth: 2 }} isAnimationActive={false} />
        ))}
      </ComposedChart>
    </ChartContainer>
  );
}

function Reading({ row: { b, o }, official }: { row: Row; official: boolean }) {
  return (
    <div className="flex w-full items-baseline justify-between gap-5">
      <Source official={official} className="text-muted-foreground">{official ? CONFIG.official.label : CONFIG.buyers.label}</Source>
      <span className="text-right">
        <b className="font-semibold tabular-nums">{official ? takaRange(o!.low, o!.high) : taka(b!.median)}</b>
        {!official && <span className="block text-xs text-muted-foreground">{b!.low !== b!.high && `${takaRange(b!.low, b!.high)}, `}{num(b!.reports)}টি দাম</span>}
      </span>
    </div>
  );
}
