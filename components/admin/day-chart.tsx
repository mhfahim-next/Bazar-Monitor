"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { bnDigits, dayLabel, num } from "@/lib/format";
import type { TrafficDay } from "@/lib/types";
import { partOfDay } from "./origin";

const TICK = { fill: "var(--muted-foreground)" };
const axis = { tick: TICK, tickLine: false, axisLine: false } as const;
const yWidth = (max: number) => 18 + 8 * num(max).length;

/** One count a day. Visitors are a green line, prices the orange columns that stand for buyers everywhere else. */
export function DayChart({ days, of }: { days: TrafficDay[]; of: "visitors" | "reports" }) {
  const label = of === "visitors" ? "ভিজিটর" : "জমা পড়া দাম";
  const config = { [of]: { label, color: of === "visitors" ? "var(--primary)" : "var(--chart-1)" } } satisfies ChartConfig;
  const max = Math.max(...days.map((d) => d[of]));
  const shared = { data: days, margin: { top: 8, right: 8, bottom: 0, left: 0 } };
  const inside = (
    <>
      <CartesianGrid vertical={false} />
      <XAxis dataKey="day" tickFormatter={dayLabel} {...axis} tickMargin={10} minTickGap={36} />
      <YAxis allowDecimals={false} tickFormatter={(v: number) => num(v)} {...axis} tickMargin={6} width={yWidth(max)} />
      <ChartTooltip cursor={of === "visitors" ? { stroke: "var(--border)" } : { fill: "var(--muted)" }}
        content={<ChartTooltipContent className="px-3 py-2 text-sm" labelFormatter={(_, p) => dayLabel(p[0].payload.day)} formatter={(_, __, item) => <Reading day={item.payload as TrafficDay} of={of} />} />} />
    </>
  );
  return (
    <figure className="min-w-0" aria-label={`দিনে কত ${label}, ${dayLabel(days[0].day)} থেকে ${dayLabel(days.at(-1)!.day)}। সংখ্যাগুলো নিচের তালিকায় আছে।`}>
      <ChartContainer config={config} initialDimension={{ width: 340, height: 256 }} className="aspect-auto h-64 w-full text-[13px]">
        {of === "visitors" ? (
          <AreaChart {...shared}>
            {inside}
            <Area dataKey={of} type="monotone" stroke="var(--color-visitors)" strokeWidth={2} fill="var(--color-visitors)" fillOpacity={0.12}
              activeDot={{ r: 5, stroke: "var(--card)", strokeWidth: 2 }} isAnimationActive={false} />
          </AreaChart>
        ) : (
          <BarChart {...shared} barCategoryGap="18%">
            {inside}
            <Bar dataKey={of} fill="var(--color-reports)" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
          </BarChart>
        )}
      </ChartContainer>
      <details className="mt-2">
        <summary className="w-fit py-1.5 text-[15px] font-medium text-primary">দিন ধরে তালিকা</summary>
        <div className="max-h-72 overflow-auto">
          <Table className="text-[15px] tabular-nums">
            <TableHeader><TableRow><TableHead className="pl-0">তারিখ</TableHead><TableHead className="text-right">ভিজিটর</TableHead><TableHead className="text-right">পাতা দেখা</TableHead><TableHead className="pr-0 text-right">দাম</TableHead></TableRow></TableHeader>
            <TableBody>
              {[...days].reverse().map((d) => (
                <TableRow key={d.day}><TableCell className="pl-0">{dayLabel(d.day)}</TableCell><TableCell className="text-right">{num(d.visitors)}</TableCell><TableCell className="text-right">{num(d.views)}</TableCell><TableCell className="pr-0 text-right">{num(d.reports)}</TableCell></TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </details>
    </figure>
  );
}

function Reading({ day, of }: { day: TrafficDay; of: "visitors" | "reports" }) {
  return of === "visitors"
    ? <span><b className="tabular-nums">{num(day.visitors)}</b> জন, <b className="tabular-nums">{num(day.views)}</b>টি পাতা দেখেছেন</span>
    : <span><b className="tabular-nums">{num(day.reports)}</b>টি দাম জমা</span>;
}

const hourName = (h: number) => `${partOfDay(h)} ${bnDigits(h % 12 || 12)}টা`;

/** Which hours of the day people come. */
export function HourChart({ hours }: { hours: number[] }) {
  const rows = hours.map((views, hour) => ({ hour, views }));
  return (
    <figure className="min-w-0" aria-label={`দিনের কোন সময়ে কত পাতা দেখা হয়। সবচেয়ে বেশি ${hourName(hours.indexOf(Math.max(...hours)))}।`}>
      <ChartContainer config={{ views: { label: "পাতা দেখা", color: "var(--primary)" } }} initialDimension={{ width: 340, height: 208 }} className="aspect-auto h-52 w-full text-[13px]">
        <BarChart data={rows} margin={{ top: 8, right: 0, bottom: 0, left: 0 }} barCategoryGap="18%">
          <CartesianGrid vertical={false} />
          <XAxis dataKey="hour" tickFormatter={hourName} ticks={[0, 6, 12, 18]} {...axis} tickMargin={10} interval={0} />
          <YAxis allowDecimals={false} tickFormatter={(v: number) => num(v)} {...axis} tickMargin={6} width={yWidth(Math.max(...hours))} />
          <ChartTooltip cursor={{ fill: "var(--muted)" }} content={<ChartTooltipContent className="px-3 py-2 text-sm" labelFormatter={(_, p) => hourName(p[0].payload.hour)}
            formatter={(v) => <span><b className="tabular-nums">{num(Number(v))}</b>টি পাতা দেখা</span>} />} />
          <Bar dataKey="views" fill="var(--color-views)" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
        </BarChart>
      </ChartContainer>
    </figure>
  );
}
