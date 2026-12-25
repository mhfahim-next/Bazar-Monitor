import { dayNumber } from "@/lib/format";
import type { ChartDay } from "@/lib/types";

const W = 224, H = 48, EDGE = 2;
type Point = [x: number, y: number];

const round = (n: number) => Math.round(n * 10) / 10;

/** A smooth line through the points that never rises above or falls below them (Fritsch and Carlson). */
function curve(p: Point[]) {
  const slope = p.slice(1).map(([x, y], i) => (y - p[i][1]) / (x - p[i][0]));
  const lean = p.map((_, i) => {
    const a = slope[i - 1] ?? slope[i], b = slope[i] ?? slope[i - 1];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return p.slice(1).map(([x, y], i) => {
    const [x0, y0] = p[i], third = (x - x0) / 3;
    return `C${[x0 + third, y0 + lean[i] * third, x - third, y - lean[i + 1] * third, x, y].map(round).join(" ")}`;
  }).join("");
}

/** The shape of the last weeks, without numbers. The card around it says what they are. Drawn on the server, so it needs no chart library. */
export function Sparkline({ data }: { data: ChartDay[] }) {
  // Room above and below, so that a small change looks small and a steady price sits in the middle.
  const lo = Math.min(...data.map((d) => d.low)), hi = Math.max(...data.map((d) => d.high)), room = hi * 0.08;
  const from = dayNumber(data[0].day), span = dayNumber(data[data.length - 1].day) - from;
  const line = (value: (d: ChartDay) => number) => data.map((d): Point => [
    ((dayNumber(d.day) - from) / span) * W, EDGE + ((hi + room - value(d)) / (hi - lo + 2 * room)) * (H - 2 * EDGE),
  ]);
  const start = ([x, y]: Point) => `${round(x)} ${round(y)}`;
  const top = line((d) => d.high), bottom = line((d) => d.low).reverse(), middle = line((d) => (d.low + d.high) / 2);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden className="pointer-events-none h-12 w-full overflow-visible text-chart-2">
      <path d={`M${start(top[0])}${curve(top)}L${start(bottom[0])}${curve(bottom)}Z`} fill="currentColor" fillOpacity={0.14} />
      <path d={`M${start(middle[0])}${curve(middle)}`} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
