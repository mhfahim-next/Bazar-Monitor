// The shopping list: what is on it, how it travels in a link, and what it costs. No imports that run, so tests can load it.
import type { GovPrice, Overview, Product } from "./types";

export type ListItem = { id: string; unit: string; qty: number };
/** What one unit costs. A buyers' price has the same low and high. `country`: not from the chosen district. */
export type ListPrice = { low: number; high: number; official: boolean; country: boolean; fixed?: true };
/** Keyed by priceKey(). */
export type PriceBook = Record<string, ListPrice>;
export type ListRow = { item: ListItem; product: Product; price: ListPrice | null };

/** More than anyone buys at once, and short enough for a link. */
export const MAX_ITEMS = 60;
const MAX_QTY = 100;

export const priceKey = (id: string, unit: string) => `${id} ${unit}`;

/** "alu_2,ada_0.5,lau_1_কেজি": the unit is only named when it is not the product's usual one. */
export function encodeList(items: ListItem[], products: Product[]) {
  return items.slice(0, MAX_ITEMS).flatMap(({ id, unit, qty }) => {
    const p = products.find((x) => x.id === id);
    return p ? [`${id}_${qty}${unit === p.unit_bn ? "" : `_${encodeURIComponent(unit)}`}`] : [];
  }).join(",");
}

/** Anything unknown is left out, so a link can never put its own words on the page or in the picture. */
export function decodeList(text: unknown, products: Product[]): ListItem[] {
  if (typeof text !== "string") return [];
  const found = new Map<string, ListItem>();
  for (const part of text.split(",").slice(0, MAX_ITEMS)) {
    const [id, amount, unitText] = part.split("_");
    const p = products.find((x) => x.id === id);
    const qty = Number(amount), unit = unitText ?? p?.unit_bn;
    if (p && unit && p.units.includes(unit) && qty > 0 && qty <= MAX_QTY) found.set(id, { id, unit, qty: Math.round(qty * 100) / 100 });
  }
  return [...found.values()];
}

type Sources = { buyers: Overview[]; official: GovPrice[] };

/**
 * Buyers' prices of this week first, then the official ones, then an older buyers' price. Where the district
 * has none of these, the whole country's in the same order.
 */
export function buildPriceBook(products: Product[], here: Sources, country: Sources | null): PriceBook {
  const pick = ({ buyers, official }: Sources, id: string, unit: string, isCountry: boolean): ListPrice | null => {
    const o = buyers.find((x) => x.product_id === id && x.unit_bn === unit);
    const same = official.filter((x) => x.product_id === id && x.unit_bn === unit);
    if (o?.median) return { low: o.median, high: o.median, official: false, country: isCountry };
    if (same.length) return { low: Math.min(...same.map((x) => x.low)), high: Math.max(...same.map((x) => x.high)), official: true, country: isCountry, ...(same.some((x) => x.fixed) && { fixed: true as const }) };
    return o?.last_price ? { low: o.last_price, high: o.last_price, official: false, country: isCountry } : null;
  };
  const book: PriceBook = {};
  for (const p of products) for (const unit of p.units) {
    const price = pick(here, p.id, unit, false) ?? (country && pick(country, p.id, unit, true));
    if (price) book[priceKey(p.id, unit)] = price;
  }
  return book;
}

export const listRows = (items: ListItem[], products: Product[], book: PriceBook): ListRow[] =>
  items.flatMap((item) => {
    const product = products.find((p) => p.id === item.id);
    return product?.units.includes(item.unit) ? [{ item, product, price: book[priceKey(item.id, item.unit)] ?? null }] : [];
  });

/** `unknown` counts the goods without any price: they are not in the total. */
export const listTotal = (rows: ListRow[]) => rows.reduce((sum, { item, price }) => ({
  low: sum.low + (price?.low ?? 0) * item.qty,
  high: sum.high + (price?.high ?? 0) * item.qty,
  unknown: sum.unknown + (price ? 0 : 1),
}), { low: 0, high: 0, unknown: 0 });
