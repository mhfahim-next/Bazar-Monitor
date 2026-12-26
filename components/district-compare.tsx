"use client";

import { useState } from "react";
import { DistrictBars } from "@/components/district-bars";
import { QuickLink } from "@/components/quick-link";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { COLUMNS, SQUARES, STEPS, shades } from "@/lib/district-map";
import { FIXED, dateLabel, dayLabel, num, taka, takaRange } from "@/lib/format";
import type { District, DistrictPrice, GovKind, GovPlace } from "@/lib/types";
import { cn } from "@/lib/utils";

const middleOf = (p: GovPlace) => (p.low + p.high) / 2;
/** As taka(), without the sign. */
const short = (n: number) => num(n, n < 20 ? 1 : 0);

/** With fewer districts than this a map is mostly empty, and the list says it all. */
const ENOUGH = 5;

type Props = { buyers: DistrictPrice[]; official: GovKind[]; districts: District[]; product: string; unit: string; good?: number; current: string | null };

/** Where a product is cheap and where it is dear: official prices on a map, buyers' prices as a list. */
export function DistrictCompare({ buyers, official, districts, product, unit, good, current }: Props) {
  const [source, setSource] = useState(official.length ? "official" : "buyers");
  // The kind chosen here, else the one the page is about, else the one that most districts have.
  const [picked, setPicked] = useState<number>();
  const kind = official.find((k) => k.good === picked) ?? official.find((k) => k.good === good) ?? official[0];
  const link = (district: string, of = good) => `/product/${product}?district=${district}&unit=${unit}${of ? `&gov=${of}` : ""}`;
  return (
    <div className="grid gap-5">
      {kind && (
        <ToggleGroup aria-label="কার দাম" variant="outline" value={[source]} onValueChange={(v: string[]) => v[0] && setSource(v[0])}>
          <ToggleGroupItem value="official">সরকারি দাম</ToggleGroupItem>
          <ToggleGroupItem value="buyers">ক্রেতাদের দাম</ToggleGroupItem>
        </ToggleGroup>
      )}
      {source === "official" && kind ? (
        <>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            {official.length > 1 && (
              <select aria-label="কোন ধরনের" className="h-11 max-w-full rounded-xl border border-input bg-card px-3" value={kind.good} onChange={(e) => setPicked(Number(e.target.value))}>
                {official.map((k) => <option key={k.good} value={k.good}>{k.name}, {num(k.rows.length)} জেলা</option>)}
              </select>
            )}
            <p className="text-muted-foreground">{official.length > 1 ? "" : `${kind.name}, ${num(kind.rows.length)}টি জেলায়, `}প্রতি {kind.unit_bn} টাকায়।</p>
          </div>
          <div className={cn("grid items-start gap-6", kind.rows.length >= ENOUGH && "lg:grid-cols-[1.25fr_1fr]")}>
            {kind.rows.length >= ENOUGH && <Squares rows={kind.rows} districts={districts} current={current} link={(d) => link(d, kind.good)} />}
            <DistrictBars key={kind.good} official districts={districts} current={current} link={(d) => link(d, kind.good)} rows={kind.rows.map((r) => ({
              district_id: r.place, value: middleOf(r), label: takaRange(r.low, r.high), note: r.fixed ? FIXED : dayLabel(r.on_date), title: r.fixed ? `${FIXED}, ${dayLabel(r.on_date)}` : undefined,
            }))} />
          </div>
        </>
      ) : (
        <>
          <p className="text-muted-foreground">গত ৩০ দিনের মাঝামাঝি দাম, প্রতি {unit} টাকায়। জেলায় চাপ দিলে তার ইতিহাস দেখা যাবে।</p>
          <DistrictBars districts={districts} current={current} link={(d) => link(d)} rows={buyers.map((r) => ({
          district_id: r.district_id, value: r.median, label: taka(r.median), note: `${num(r.reports)}টি`, title: `${taka(r.low)} থেকে ${taka(r.high)}, ${num(r.reports)}টি দাম`,
        }))} />
        </>
      )}
    </div>
  );
}

/** As people there call them, where the whole name does not fit in a square. */
const SHORT: Record<string, string> = { chapainawabganj: "চাঁপাই", brahmanbaria: "বি.বাড়িয়া" };
// One colour from light to dark. The strongest is still light enough for the ordinary ink on it.
const FILL = ["bg-chart-2/10", "bg-chart-2/22", "bg-chart-2/34", "bg-chart-2/47", "bg-chart-2/60"];

function Squares({ rows, districts, current, link }: { rows: GovPlace[]; districts: District[]; current: string | null; link: (district: string) => string }) {
  const [picked, setPicked] = useState(current);
  const [before, setBefore] = useState(current);
  if (before !== current) { setBefore(current); setPicked(current); }
  const shade = shades(rows.map(middleOf));
  const at = new Map(rows.map((r, i) => [r.place, { ...r, shade: shade[i] }]));
  // Four digits do not fit in a square on a phone. There the colour tells, and a touch gives the price.
  const wide = rows.some((r) => r.high >= 1000);
  const chosen = districts.find((d) => d.id === picked);
  const price = chosen && at.get(chosen.id);
  return (
    <div className="@container grid gap-3">
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${COLUMNS}, minmax(0, 1fr))` }} role="group" aria-label="জেলার মানচিত্র">
        {districts.map((d) => {
          const [column, row] = SQUARES[d.id] ?? [], p = at.get(d.id);
          return column === undefined ? null : (
            <button key={d.id} type="button" style={{ gridColumn: column + 1, gridRow: row + 1 }} aria-pressed={d.id === picked} onClick={() => setPicked(d.id)}
              aria-label={`${d.name_bn}: ${p ? `${takaRange(p.low, p.high)} প্রতি ${p.unit_bn}` : "দাম নেই"}`} title={d.name_bn}
              className={cn("grid aspect-square place-content-center rounded-md text-center leading-tight outline-offset-1 hover:outline-2 hover:outline-foreground/40 focus-visible:outline-2 focus-visible:outline-ring aria-pressed:outline-2 aria-pressed:outline-foreground @xl:aspect-[1/0.8]",
                p ? FILL[p.shade] : "border border-dashed border-muted-foreground/50 text-muted-foreground")}>
              <span className="hidden text-[11px] whitespace-nowrap @xl:block">{SHORT[d.id] ?? d.name_bn}</span>
              {p ? (
                <span className={cn("text-[11px] font-semibold tabular-nums @xl:block @xl:text-[13px]", wide && "hidden")}>
                  {short(p.low)}{p.high !== p.low && <><span className="hidden @xl:inline">–</span><br className="@xl:hidden" />{short(p.high)}</>}
                </span>
              ) : <span className="text-xs" aria-hidden>–</span>}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <span className="flex items-center gap-1.5">কম দাম{Array.from({ length: STEPS }, (_, i) => <span key={i} className={cn("h-3.5 w-5 rounded-sm border", FILL[i])} aria-hidden />)}বেশি দাম</span>
        <span className="flex items-center gap-1.5"><span className="h-3.5 w-5 rounded-sm border border-dashed border-muted-foreground/50" aria-hidden />দাম প্রকাশ হয়নি</span>
      </div>
      <p className="min-h-12 rounded-xl bg-muted/60 px-3.5 py-2.5" aria-live="polite">
        {!chosen ? "কোনো ঘরে চাপ দিলে জেলার নাম আর দাম দেখা যাবে।" : (
          <><b>{chosen.name_bn}:</b> {price ? `${takaRange(price.low, price.high)} প্রতি ${price.unit_bn}, ${dateLabel(price.on_date)}${price.fixed ? `, ${FIXED}` : ""}।` : "কয়েক দিনের মধ্যে এই ধরনের সরকারি দাম প্রকাশ হয়নি।"}{" "}
            {chosen.id !== current && <QuickLink href={link(chosen.id)} scroll={false} className="font-medium text-primary underline underline-offset-4">এই জেলার ইতিহাস দেখুন</QuickLink>}</>
        )}
      </p>
    </div>
  );
}
