import { num } from "./format";
import type { Overview, Product } from "./types";

/** Prices needed in both weeks before a change is worth announcing. One odd price would otherwise lead the list. */
export const ENOUGH = 3;

/** This unit's prices, among the overview rows of all products. */
export const priceIn = (prices: Overview[], product: string, unit: string) =>
  prices.find((o) => o.product_id === product && o.unit_bn === unit);

/** The ways a product can be entered. `per` converts to the unit the price is stored in. */
export type EntryUnit = { label: string; unit: string; per: number };

const PIECES: Record<string, number> = { হালি: 4, শত: 100 };

// A হালি is always four pieces and a শত a hundred, so pieces are converted. A piece and a kilo are not
// interchangeable, so those two stay separate units with separate prices.
export const entryUnits = (p: Product): EntryUnit[] =>
  p.units.flatMap((u) => [
    { label: u, unit: u, per: 1 },
    ...(PIECES[u] ? [{ label: "পিস", unit: u, per: 1 / PIECES[u] }] : []),
  ]);

const AMOUNTS: Record<string, [number, string][]> = {
  কেজি: [[0.25, "২৫০ গ্রাম"], [0.5, "আধা কেজি"], [1, "১ কেজি"], [2, "২ কেজি"], [5, "৫ কেজি"]],
  লিটার: [[0.5, "আধা লিটার"], [1, "১ লিটার"], [2, "২ লিটার"], [5, "৫ লিটার"]],
  হালি: [[1, "১ হালি"], [3, "১ ডজন"], [7.5, "৩০টি"]],
  শত: [[0.5, "৫০টি"], [1, "১০০টি"], [2, "২০০টি"]],
};
// Spices are bought by the pinch, onions by the kilo.
const SPICES: [number, string][] = [[0.05, "৫০ গ্রাম"], [0.1, "১০০ গ্রাম"], ...AMOUNTS["কেজি"]];
export const amountsFor = (label: string, category: string) =>
  category === "mosla" && label === "কেজি" ? SPICES : AMOUNTS[label] ?? [1, 2, 3].map((n) => [n, `${num(n)} ${label}`] as [number, string]);

const WEIGHTS = [0.25, 0.5, 0.75, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 25, 30, 40, 50];
/** The amounts the shopping list steps through. */
export const stepsFor = (unit: string, category: string) =>
  unit === "কেজি" || unit === "লিটার" ? (category === "mosla" ? [0.05, 0.1, ...WEIGHTS] : WEIGHTS)
    : unit === "শত" ? [0.25, 0.5, 1, 1.5, 2, 3, 4, 5] : Array.from({ length: 50 }, (_, i) => i + 1);

export const quantityLabel = (n: number, unit: string) =>
  n < 1 && unit === "কেজি" ? `${num(n * 1000)} গ্রাম` : n < 1 && unit === "লিটার" ? `${num(n * 1000)} মিলি`
    : unit === "শত" ? `${num(n * 100)}টি` : `${num(n, 2)} ${unit}`;
