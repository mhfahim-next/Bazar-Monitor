// What a family's month of groceries costs at the official prices, month by month. The list stays the same, only the prices move.
// No imports that run on the server only, so the browser and the tests can load it.
import { GOV_GOODS, govGood } from "./gov-prices";
import type { GovPrice } from "./types";

/** The amounts below are for this many people. */
export const FAMILY = 4;
export const SIZES = [2, 3, 4, 5, 6];
/** Months on the chart, this one included: enough to compare with the same month a year ago. */
export const MONTHS = 15;

export type Group = "chal" | "mudi" | "sobji" | "mach" | "dim";
export const GROUPS: [Group, string][] = [["chal", "চাল"], ["mach", "মাছ ও মাংস"], ["mudi", "ডাল, তেল, আটা, চিনি"], ["sobji", "সবজি ও মসলা"], ["dim", "ডিম ও দুধ"]];

type Need = {
  product: string; group: Group;
  /** For four people for a month, in the unit of the official price. Our own estimate. Nought: only offered. */
  qty: number;
  /** The department's goods that will do, best first, where that is not simply all of the product's. */
  goods?: number[];
};
export const BASKET: Need[] = [
  { product: "mota-chal", group: "chal", qty: 35, goods: [1015, 604, 616, 613] },
  { product: "moshur-dal", group: "mudi", qty: 3, goods: [798, 797, 2994] },
  { product: "soyabin-tel", group: "mudi", qty: 5, goods: [818, 21008] },
  { product: "chini", group: "mudi", qty: 2 },
  { product: "lobon", group: "mudi", qty: 1 },
  { product: "alu", group: "sobji", qty: 8, goods: [943, 945, 947] },
  { product: "peyaj", group: "sobji", qty: 5 },
  { product: "roshun", group: "sobji", qty: 1, goods: [834, 836] },
  { product: "kacha-morich", group: "sobji", qty: 1, goods: [837] },
  { product: "begun", group: "sobji", qty: 3 },
  { product: "mishti-kumra", group: "sobji", qty: 3 },
  { product: "kacha-pepe", group: "sobji", qty: 3 },
  { product: "lau", group: "sobji", qty: 4 },
  { product: "broiler", group: "mach", qty: 4 },
  { product: "pangash", group: "mach", qty: 3 },
  { product: "tilapia", group: "mach", qty: 2 },
  { product: "dim", group: "dim", qty: 12 },
  { product: "dudh", group: "dim", qty: 4 },
  { product: "atta", group: "mudi", qty: 0, goods: [627, 628] },
  { product: "mug-dal", group: "mudi", qty: 0, goods: [799, 800] },
  { product: "shorishar-tel", group: "mudi", qty: 0, goods: [816, 815] },
  { product: "ada", group: "sobji", qty: 0, goods: [840, 839] },
  { product: "rui", group: "mach", qty: 0, goods: [879, 878] },
  { product: "goru", group: "mach", qty: 0 },
];

const goodsOf = (n: Need) => n.goods ?? GOV_GOODS[n.product].map(([good]) => good);
const unitOf = (n: Need) => { const [good, unit] = GOV_GOODS[n.product][0]; return govGood(good, unit).unit_bn; };
export const COST_GOODS = BASKET.flatMap(goodsOf);

/** One product's price in each month, for one unit. `country`: the district has none, so it is the national average. */
export type CostRow = { product: string; name: string; unit: string; country: boolean; prices: number[] };
/** `months`: "2026-12", oldest first. `until`: the newest day with a price. `fixed`: some prices were corrected by the admin. */
export type Cost = { months: string[]; until: string; rows: CostRow[]; fixed?: boolean };

/** The first day that is needed for the chart. */
export const costSince = (today: string) => {
  const [year, month] = today.split("-").map(Number);
  return new Date(Date.UTC(year, month - MONTHS, 1)).toISOString().slice(0, 10);
};

const median = (all: number[]) => {
  const sorted = [...all].sort((a, b) => a - b), m = sorted.length >> 1;
  return sorted.length % 2 ? sorted[m] : (sorted[m - 1] + sorted[m]) / 2;
};

/** A month's price is the middle one of its days, so a day with a typing mistake does not move it. */
function monthly(prices: GovPrice[], months: string[], unit: string) {
  const days = Map.groupBy(prices.filter((p) => p.unit_bn === unit), (p) => p.on_date.slice(0, 7));
  return months.map((m) => { const d = days.get(m); return d ? median(d.map((p) => (p.low + p.high) / 2)) : null; });
}

/** A month without a price takes the one before it, and at the start the one after. */
function filled(prices: (number | null)[]) {
  let last = prices.find((p) => p !== null)!;
  return prices.map((p) => Math.round((last = p ?? last) * 100) / 100);
}

/** Below this share of the months a district's prices say too little about how they moved. */
const SHARE = 0.6;

/** `here` is null for the whole country. Null when there are no prices for two months yet. */
export function costOf(here: GovPrice[] | null, country: GovPrice[]): Cost | null {
  const months = [...new Set(country.map((p) => p.on_date.slice(0, 7)))].sort().slice(-MONTHS);
  if (months.length < 2) return null;
  const pick = (all: Map<number, GovPrice[]>, need: Need, isCountry: boolean): CostRow | null => {
    const goods = goodsOf(need), unit = unitOf(need);
    const best = goods.flatMap((good) => {
      const own = all.get(good);
      if (!own) return [];
      const prices = monthly(own, months, unit), count = prices.filter((p) => p !== null).length;
      // Without a price of this month or the last one it cannot say what things cost now.
      return count && prices.slice(-2).some((p) => p !== null) && (isCountry || count >= months.length * SHARE) ? [{ prices, count, name: own[0].name }] : [];
    }).sort((a, b) => b.count - a.count)[0];
    return best ? { product: need.product, name: best.name, unit, country: isCountry && !!here, prices: filled(best.prices) } : null;
  };
  const byGood = (all: GovPrice[]) => Map.groupBy(all, (p) => p.good);
  const own = here && byGood(here), whole = byGood(country);
  const rows = BASKET.flatMap((need) => (own && pick(own, need, false)) ?? pick(whole, need, true) ?? []);
  const until = [...(here ?? []), ...country].map((p) => p.on_date).sort().at(-1)!;
  return { months, until, rows, fixed: [...(here ?? []), ...country].some((p) => p.fixed) };
}

/** Amounts that a person changed, for FAMILY people. */
export type Own = { id: string; qty: number };

export type Line = CostRow & { group: Group; qty: number; cost: number; diff: number };
export type Sum = { lines: Line[]; totals: number[]; now: number; month: number; year: number | null; groups: { name: string; cost: number }[] };

const round = (n: number) => Math.round(n * 100) / 100;

/** The list for this many people: what it costs now, how that moved, and what moved it. */
export function sumUp({ months, rows }: Cost, people: number, own: Own[] = []): Sum {
  const last = months.length - 1;
  const lines = rows.map((row): Line => {
    const need = BASKET.find((n) => n.product === row.product)!;
    const qty = round((own.find((o) => o.id === row.product)?.qty ?? need.qty) * people / FAMILY);
    return { ...row, group: need.group, qty, cost: row.prices[last] * qty, diff: (row.prices[last] - row.prices[last - 1]) * qty };
  });
  const totals = months.map((_, i) => lines.reduce((sum, l) => sum + l.prices[i] * l.qty, 0));
  // The same month a year ago, if the chart goes back that far.
  const [year, month] = months[last].split("-"), ago = months.indexOf(`${Number(year) - 1}-${month}`);
  return {
    lines, totals, now: totals[last], month: totals[last] - totals[last - 1], year: ago < 0 ? null : totals[last] - totals[ago],
    groups: GROUPS.map(([id, name]) => ({ name, cost: lines.reduce((sum, l) => sum + (l.group === id ? l.cost : 0), 0) })).filter((g) => g.cost > 0).sort((a, b) => b.cost - a.cost),
  };
}

/** What changed the bill most since last month, the largest first. Less than five taka is not worth a line. */
export const movers = (sum: Sum, most = 6) =>
  sum.lines.filter((l) => Math.abs(l.diff) >= 5).sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff)).slice(0, most);
