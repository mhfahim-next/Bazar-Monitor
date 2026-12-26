// What a person's own prices add up to, month by month.
import type { MyReport, Product } from "./types";

/** The most prices the database gives back at once. */
export const MOST = 200;
export type Spent = { id: string; name: string; total: number };
/** `partial`: there were more prices this month than we have. */
export type MonthSpent = { month: string; total: number; count: number; days: number; partial: boolean; groups: Spent[]; products: Spent[] };

const sumBy = (rows: MyReport[], keyOf: (r: MyReport) => [string, string]): Spent[] => {
  const all = new Map<string, Spent>();
  for (const r of rows) {
    const [id, name] = keyOf(r), old = all.get(id);
    all.set(id, { id, name, total: (old?.total ?? 0) + r.total_price });
  }
  return [...all.values()].sort((a, b) => b.total - a.total);
};

/** Newest month first. */
export function spending(rows: MyReport[], products: Product[]): MonthSpent[] {
  const known = new Map(products.map((p) => [p.id, p]));
  const months = [...new Set(rows.map((r) => r.bought_on.slice(0, 7)))].sort().reverse();
  const all = months.map((month, i): MonthSpent => {
    const own = rows.filter((r) => r.bought_on.startsWith(month));
    return {
      month, count: own.length, days: new Set(own.map((r) => r.bought_on)).size, total: own.reduce((sum, r) => sum + r.total_price, 0),
      partial: rows.length >= MOST && i === months.length - 1,
      groups: sumBy(own, (r) => { const p = known.get(r.product_id); return p ? [p.category_id, p.category_bn] : ["other", "অন্যান্য"]; }),
      products: sumBy(own, (r) => [r.product_id, known.get(r.product_id)?.name_bn ?? "অন্যান্য"]),
    };
  });
  // Half of a month looks like a cheap one, so the oldest is left out when it may be cut off.
  return all.length > 1 ? all.filter((m) => !m.partial) : all;
}
