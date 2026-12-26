"use client";

import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { monthLabel, num, taka } from "@/lib/format";
import { niceTicks } from "./history-chart";

const CONFIG = { total: { label: "খরচ", color: "var(--chart-2)" } } satisfies ChartConfig;

/** The bill of each month. In a file of its own because the chart library is large: household.tsx loads it after the rest of the page. */
export default function CostPlot({ months, totals }: { months: string[]; totals: number[] }) {
  const rows = months.map((month, i) => ({ month, total: Math.round(totals[i]) }));
  const ticks = niceTicks(Math.min(...totals), Math.max(...totals));
  // Counted back from the newest month, so that this one is always named.
  const every = Math.ceil(months.length / 4), named = months.filter((_, i) => (months.length - 1 - i) % every === 0);
  return (
    <figure aria-label={`${monthLabel(months[0])} থেকে ${monthLabel(months.at(-1)!)} পর্যন্ত মাসের খরচের চার্ট। সংখ্যাগুলো নিচের তালিকায় আছে।`}>
      <ChartContainer config={CONFIG} initialDimension={{ width: 340, height: 256 }} className="aspect-auto h-64 w-full text-[13px]">
        <LineChart data={rows} margin={{ top: 8, right: 28, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="month" ticks={named} interval={0} tick={<Month />} height={46} tickLine={false} axisLine={false} tickMargin={10} />
          <YAxis domain={[ticks[0], ticks[ticks.length - 1]]} ticks={ticks} tickFormatter={(v: number) => num(v)}
            tick={{ fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} tickMargin={8} width={16 + 8 * Math.max(...ticks.map((t) => num(t).length))} />
          <ChartTooltip content={
            <ChartTooltipContent className="px-3 py-2 text-sm" labelFormatter={(_, payload) => monthLabel(payload[0].payload.month)}
              formatter={(value) => <b className="font-semibold tabular-nums">{taka(Number(value))}</b>} />
          } />
          {/* A line and no filled area: the scale does not begin at nought. */}
          <Line dataKey="total" type="monotone" stroke="var(--color-total)" strokeWidth={2}
            dot={{ r: 3.5, fill: "var(--color-total)", stroke: "var(--card)", strokeWidth: 1.5 }} activeDot={{ r: 5, stroke: "var(--card)", strokeWidth: 2 }} isAnimationActive={false} />
        </LineChart>
      </ChartContainer>
    </figure>
  );
}

/** The month with its year under it. Recharts fills in the place. */
function Month({ x, y, payload }: { x?: number; y?: number; payload?: { value: string } }) {
  const [month, year] = monthLabel(payload!.value).split(" ");
  return (
    <text x={x} y={y} textAnchor="middle" fill="var(--muted-foreground)">
      <tspan x={x} dy="0.71em">{month}</tspan><tspan x={x} dy="1.35em">{year}</tspan>
    </text>
  );
}
