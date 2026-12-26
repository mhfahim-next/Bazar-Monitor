import { PlusIcon } from "lucide-react";
import { FIXED, dayLabel, num, taka, takaRange } from "@/lib/format";
import type { GovSummary, Overview, Product } from "@/lib/types";
import { priceIn } from "@/lib/units";
import { Change } from "./change";
import { ProductIcon } from "./product-icon";
import { SpotlightGlow } from "./velora/spotlight";
import { Source } from "./source-dot";
import { QuickLink } from "@/components/quick-link";

/** The buyers' price of this week leads, because it is from the market itself. Without one the official price does, and only then an older one. */
export function PriceCard({ product: p, prices, official, newest, at }: {
  product: Product; prices: Overview[]; official?: GovSummary;
  /** The day named above the list. An older official price says its own day. */
  newest?: string; at: string;
}) {
  // The usual unit, unless only another one has a price. Others with a fresh price go underneath.
  const rows = p.units.flatMap((u) => priceIn(prices, p.id, u) ?? []);
  const o = rows.find((r) => r.median) ?? rows[0];
  const unit = o?.unit_bn ?? p.unit_bn;
  const others = rows.filter((r) => r !== o && r.median);
  const officialDay = `${official && official.on_date !== newest ? `, ${dayLabel(official.on_date)}` : ""}${official?.fixed ? `, ${FIXED}` : ""}`;
  const buyers = o?.median ? { price: o.median, note: `, ${num(o.reports)}টি দাম` }
    : o?.last_price ? { price: o.last_price, note: `, ${dayLabel(o.last_on!)}` } : null;
  const fresh = !!o?.median;
  const officialLeads = !!official && !fresh;
  const trend = official?.trend;
  const arrow = trend && <Change now={trend.now} before={trend.before} title={`সরকারি দাম, ${dayLabel(trend.since)} তারিখের তুলনায়`} />;
  return (
    // Off the screen it is not drawn at all: there are more than a hundred of these.
    <li data-spotlight className="[content-visibility:auto] [contain-intrinsic-size:auto_5.5rem] group relative isolate flex items-center gap-3 overflow-hidden rounded-2xl border bg-card p-3 pr-4 shadow-xs transition-[box-shadow,border-color] focus-within:ring-2 focus-within:ring-ring hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5">
      <SpotlightGlow />
      <ProductIcon id={p.picture} category={p.category_id} className="size-14" />
      <div className="grid min-w-0 flex-1 gap-0.5">
        <QuickLink href={`/product/${p.id}?${at}&unit=${unit}`} className="text-[17px] leading-tight font-semibold outline-none after:absolute after:inset-0 focus-visible:outline-none">
          {p.name_bn}
        </QuickLink>
        {officialLeads ? <Source official className="text-sm text-muted-foreground">সরকারি{officialDay}</Source>
          : buyers ? <Source className="text-sm text-muted-foreground">ক্রেতাদের{buyers.note}</Source>
          : <p className="text-sm text-muted-foreground">এখনো দাম আসেনি</p>}
        {others.map((r) => (
          <p key={r.unit_bn} className="text-sm text-muted-foreground">{r.unit_bn} হিসাবে <b className="font-semibold text-foreground tabular-nums">{taka(r.median!)}</b></p>
        ))}
        {officialLeads && buyers && <Second unit={unit} price={taka(buyers.price)}>ক্রেতাদের{buyers.note}</Second>}
        {!officialLeads && official && <Second official unit={official.unit_bn} price={takaRange(official.low, official.high)} arrow={!o.prev_median && arrow}>সরকারি{officialDay}</Second>}
      </div>
      <div className="grid justify-items-end gap-1">
        {officialLeads ? <Price unit={official.unit_bn}>{takaRange(official.low, official.high)}</Price>
          : buyers && <Price muted={!fresh} unit={unit}>{taka(buyers.price)}</Price>}
        {fresh ? <Change now={o.median} before={o.prev_median} title="গত সপ্তাহের চেয়ে" /> : (
          <div className="flex items-center gap-1.5">
            {officialLeads && arrow}
            <QuickLink href={`/add?product=${p.id}&${at}`} aria-label={`${p.name_bn}, আপনার দাম দিন`}
              className="relative z-10 flex h-7 items-center gap-1 rounded-full bg-primary px-2.5 text-sm font-medium text-primary-foreground transition-colors outline-none before:absolute before:-inset-2 hover:bg-primary/85 focus-visible:ring-3 focus-visible:ring-ring/50">
              <PlusIcon className="size-3.5" aria-hidden />দাম দিন
            </QuickLink>
          </div>
        )}
      </div>
    </li>
  );
}

const Price = ({ children, unit, muted }: { children: React.ReactNode; unit: string; muted?: boolean }) => (
  <p className="whitespace-nowrap">
    <span className={`text-xl leading-none font-bold tabular-nums ${muted ? "text-muted-foreground" : ""}`}>{children}</span>
    <span className="text-sm text-muted-foreground">/{unit}</span>
  </p>
);

/** The other source's price, on a line of its own under the name. */
const Second = ({ official, price, unit, arrow, children }: { official?: boolean; price: string; unit: string; arrow?: React.ReactNode; children: React.ReactNode }) => (
  <Source official={official} className="text-sm text-muted-foreground">
    <span>{children} <span className="whitespace-nowrap"><b className="font-semibold text-foreground tabular-nums">{price}</b>/{unit}</span> {arrow}</span>
  </Source>
);
