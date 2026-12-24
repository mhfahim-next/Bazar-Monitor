"use client";

import { useEffect, useRef, useState } from "react";
import { addDays, dayLabel, dayNumber, num, taka } from "@/lib/format";
import type { HistoryDay } from "@/lib/types";

const H = 260, TOP = 16, BOTTOM = 28, LEFT = 52, RIGHT = 64;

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

export function HistoryChart({ data, unit }: { data: HistoryDay[]; unit: string }) {
  if (data.length < 2) {
    return (
      <p className="py-8 text-center text-muted-foreground">
        {data.length ? `শুধু ${dayLabel(data[0].day)} তারিখের দাম আছে (${taka(data[0].median)}/${unit})। ` : "এই সময়ে কেউ দাম দেয়নি। "}
        আরও দাম এলে এখানে ওঠানামা দেখা যাবে।
      </p>
    );
  }
  return <Plot data={data} />;
}

// Mounted only when there is a line to draw, so the size observer always has its element.
function Plot({ data }: { data: HistoryDay[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(720);
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);

  const ticks = niceTicks(Math.min(...data.map((d) => d.low)), Math.max(...data.map((d) => d.high)));
  const y0 = ticks[0], y1 = ticks[ticks.length - 1];
  const x0 = dayNumber(data[0].day), x1 = dayNumber(data[data.length - 1].day);
  const x = (d: HistoryDay) => LEFT + ((dayNumber(d.day) - x0) / (x1 - x0)) * (w - LEFT - RIGHT);
  const y = (v: number) => TOP + (1 - (v - y0) / (y1 - y0)) * (H - TOP - BOTTOM);
  const path = (get: (d: HistoryDay) => number, rows = data) =>
    rows.map((d, i) => `${i ? "L" : "M"}${x(d).toFixed(1)},${y(get(d)).toFixed(1)}`).join("");
  const band = `${path((d) => d.high)}${path((d) => d.low, [...data].reverse()).replace("M", "L")}Z`;
  const last = data[data.length - 1];
  const hit = at === null ? null : data[Math.min(at, data.length - 1)];
  // Date labels sit at even steps along the axis, as many as fit without touching.
  const steps = Math.max(1, Math.min(4, x1 - x0, Math.floor((w - LEFT - RIGHT) / 120)));
  const labels = Array.from({ length: steps + 1 }, (_, i) => {
    const offset = Math.round((i * (x1 - x0)) / steps);
    return { day: addDays(data[0].day, offset), x: LEFT + (offset / (x1 - x0)) * (w - LEFT - RIGHT) };
  });

  return (
    <div className="chart relative min-w-0" ref={box}>
      <svg
        width={w} height={H} className="block max-w-full touch-pan-y rounded-lg" role="img" tabIndex={0}
        aria-label={`${dayLabel(data[0].day)} ${taka(data[0].median)}, ${dayLabel(last.day)} ${taka(last.median)}। তির বোতামে দিন ধরে দেখুন।`}
        onPointerMove={(e) => {
          const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
          let best = 0;
          data.forEach((d, i) => { if (Math.abs(x(d) - px) < Math.abs(x(data[best]) - px)) best = i; });
          setAt(best);
        }}
        onPointerLeave={() => setAt(null)}
        onBlur={() => setAt(null)}
        onKeyDown={(e) => {
          const step = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
          if (!step) return;
          e.preventDefault();
          setAt((i) => Math.max(0, Math.min(data.length - 1, (i ?? data.length - (step < 0 ? 0 : 1)) + step)));
        }}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={LEFT} x2={w - RIGHT} y1={y(t)} y2={y(t)} className="grid-line" />
            <text x={LEFT - 8} y={y(t) + 4} textAnchor="end">{num(t, 1)}</text>
          </g>
        ))}
        {labels.map((d, i) => (
          <text key={d.day} x={d.x} y={H - 6} textAnchor={i === 0 ? "start" : i === labels.length - 1 ? "end" : "middle"}>{dayLabel(d.day)}</text>
        ))}
        <path d={band} className="band" />
        <path d={path((d) => d.median)} className="line" />
        {hit && <line x1={x(hit)} x2={x(hit)} y1={TOP} y2={H - BOTTOM} className="cross" />}
        <circle cx={x(hit ?? last)} cy={y((hit ?? last).median)} r={5} className="dot" />
        {!hit && <text x={x(last) + 10} y={y(last.median) + 5} className="end">{taka(last.median)}</text>}
      </svg>
      {hit && (
        <div className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-xl border bg-popover px-3 py-1.5 text-[15px] whitespace-nowrap shadow-lg" style={{ left: Math.min(Math.max(x(hit), 90), w - 90) }}>
          <b className="text-lg">{taka(hit.median)}</b> {dayLabel(hit.day)}
          <span className="block text-sm text-muted-foreground">{hit.low !== hit.high && `${taka(hit.low)} থেকে ${taka(hit.high)} · `}{num(hit.reports)}টি দাম</span>
        </div>
      )}
      <details className="mt-1">
        <summary className="w-fit py-2.5 font-medium text-primary">দিন ধরে তালিকা</summary>
        <div className="max-h-80 overflow-auto">
          <table className="w-full text-right tabular-nums [&_td]:border-b [&_td]:py-2 [&_td]:pl-3 [&_td]:whitespace-nowrap [&_td:first-child]:pl-0 [&_td:first-child]:text-left [&_th]:sticky [&_th]:top-0 [&_th]:bg-card [&_th]:py-2 [&_th]:pl-3 [&_th]:text-sm [&_th]:font-medium [&_th]:text-muted-foreground [&_th:first-child]:pl-0 [&_th:first-child]:text-left">
            <thead><tr><th>তারিখ</th><th>মাঝামাঝি</th><th>কম–বেশি</th><th>কতটি দাম</th></tr></thead>
            <tbody>
              {[...data].reverse().map((d) => (
                <tr key={d.day}>
                  <td>{dayLabel(d.day)}</td><td>{taka(d.median)}</td>
                  <td>{d.low === d.high ? "–" : `${taka(d.low)}–${taka(d.high)}`}</td><td>{num(d.reports)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
