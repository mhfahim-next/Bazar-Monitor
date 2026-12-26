// Was it a good price? What someone just paid, next to what others paid and the official price.
import { dayNumber } from "./format";
import type { GovPrice, PriceInput } from "./types";

/** `here`: in the buyer's own district, otherwise in the whole country. */
export type Buyers = { here: boolean; median: number; reports: number };
export type Official = { here: boolean; low: number; high: number; on_date: string; fixed: boolean };
export type Deal = { paid: number; quantity: number; unit: string; district: string; buyers: Buyers | null; official: Official | null; first: boolean };

/** An official price further than this from the day of buying says nothing about it. */
const NEAR = 10;

/** The official price of what was bought: of its kind if that was given, otherwise from the cheapest kind to the dearest. */
export function officialOf(p: PriceInput, here: GovPrice[], country: GovPrice[]): Official | null {
  for (const prices of [here, country]) {
    const same = prices.filter((g) => g.product_id === p.product && g.unit_bn === p.unit && (p.kind === null || g.good === p.kind)
      && Math.abs(dayNumber(g.on_date) - dayNumber(p.boughtOn)) <= NEAR);
    if (same.length) return {
      here: prices === here, low: Math.min(...same.map((g) => g.low)), high: Math.max(...same.map((g) => g.high)), on_date: same.map((g) => g.on_date).sort()[0],
      fixed: same.some((g) => g.fixed),
    };
  }
  return null;
}

/** As taka() writes it, so that the difference is that of the two prices people see. */
const shown = (n: number) => (n < 20 ? Math.round(n * 10) / 10 : Math.round(n));

/** How much more (or less, below nought) was paid for one unit. Buyers count before the official price. Null when there is nothing to compare with. */
export function verdict(deal: Deal) {
  const { buyers, official } = deal, paid = shown(deal.paid);
  if (!buyers && !official) return null;
  const [low, high] = buyers ? [shown(buyers.median), shown(buyers.median)] : [official!.low, official!.high];
  const off = paid > high ? paid - high : paid < low ? paid - low : 0;
  // A few percent is the same price: shops round, and no two are alike.
  return { than: buyers ? "buyers" as const : "official" as const, off: Math.abs(off) <= (paid > high ? high : low) * 0.03 ? 0 : off, odd: paid > high * 2 || paid < low / 2 };
}
