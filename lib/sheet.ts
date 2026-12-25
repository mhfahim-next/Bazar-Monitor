import { taka } from "./format";
import type { Overview, Product, Sheet } from "./types";
import { amountsFor, entryUnits, priceIn } from "./units";

/** What nearly every market sells. A sheet starts with these, and with whatever was written there before. */
const USUAL = ["mota-chal", "miniket", "alu", "peyaj", "roshun", "ada", "kacha-morich", "begun", "tomato", "moshur-dal", "soyabin-tel", "chini", "dim", "broiler", "rui"];

/** One way to have bought something: "আধা কেজি" is half of the unit the price is kept in. */
export type Amount = { key: string; label: string; unit: string; quantity: number };
export const amountsOf = (p: Product): Amount[] =>
  entryUnits(p).flatMap((u) => amountsFor(u.label, p.category_id).map(([n, label]) => ({ key: `${u.label}|${n}`, label, unit: u.unit, quantity: n * u.per })));
/** One of the usual unit, unless something else was asked for. */
export const amountOf = (p: Product, key?: string) => {
  const all = amountsOf(p);
  return all.find((a) => a.key === key) ?? all.find((a) => a.key === `${p.unit_bn}|1`) ?? all[0];
};

/** What is typed for one product. */
export type Entry = { amount?: string; total: string };
export type Entries = Record<string, Entry>;

/** What was saved, as it would have been typed. */
export const savedEntries = (products: Product[], sheet: Sheet): Entries => Object.fromEntries(sheet.mine.flatMap((r) => {
  const p = products.find((x) => x.id === r.product);
  if (!p) return [];
  const same = amountsOf(p).filter((a) => a.unit === r.unit);
  const amount = same.find((a) => Math.abs(a.quantity - r.quantity) < 0.0005) ?? same[0];
  return amount ? [[p.id, { amount: amount.key, total: String(Math.round((r.total / r.quantity) * amount.quantity * 100) / 100) }]] : [];
}));

/** The products on a sheet: the usual ones first, then what else was written there. */
export const goodsOf = (products: Product[], sheet: Sheet, more: string[]) =>
  [...new Set([...USUAL, ...sheet.last.map((l) => l.product), ...sheet.mine.map((m) => m.product), ...more])]
    .flatMap((id) => products.find((p) => p.id === id) ?? []);

/** What to compare with: the last price in this market, else what is usual in the whole country. For the chosen amount. */
export function hintFor(p: Product, amount: Amount, sheet: Sheet, prices: Overview[]) {
  const last = sheet.last.find((l) => l.product === p.id && l.unit === amount.unit);
  const usual = last?.price ?? priceIn(prices, p.id, amount.unit)?.median;
  if (!usual) return null;
  const price = usual * amount.quantity;
  return { price, text: `${last ? "আগে" : "সাধারণত"} ${taka(price)}`, day: last?.day };
}
