// The day's official prices as a picture and a text for Facebook. What to choose is decided here, without a browser, so tests can load it.
import { FIXED, change, dateLabel, dayLabel, num, takaRange } from "./format";
import type { GovSummary, Product } from "./types";

export type PostRow = { product: Product; price: GovSummary; pct: number | null };
export type PostKind = "moves" | "staples";
export type Post = { kind: PostKind; place: string; day: string; rows: PostRow[] };

/** Rows that fit in the picture. */
export const FITS = 8;
const STAPLES = ["mota-chal", "miniket", "moshur-dal", "soyabin-tel", "alu", "peyaj", "roshun", "kacha-morich", "dim", "broiler", "goru", "chini"];
/** A change this big within a week is left out until somebody has looked at it: it is often a typing mistake. */
const WILD = 60;

/** What can be in the picture, best first. */
export function postRows(kind: PostKind, products: Product[], prices: GovSummary[]): PostRow[] {
  const byId = new Map(products.map((p) => [p.id, p]));
  const rows = prices.flatMap((price): PostRow[] => {
    const product = byId.get(price.product_id);
    return product ? [{ product, price, pct: change(price.trend?.now ?? null, price.trend?.before ?? null) }] : [];
  });
  if (kind === "staples") return STAPLES.flatMap((id) => rows.find((r) => r.product.id === id) ?? []);
  return rows.filter((r) => r.pct).sort((a, b) => Math.abs(b.pct!) - Math.abs(a.pct!));
}

/** Ticked at first. For the changes, half of the room for each direction, and more where the other has less. */
export function firstPicks(kind: PostKind, rows: PostRow[], doubted: string[]): string[] {
  const safe = rows.filter((r) => !doubted.includes(r.product.id) && Math.abs(r.pct ?? 0) <= WILD);
  if (kind === "staples") return safe.slice(0, FITS).map((r) => r.product.id);
  const up = safe.filter((r) => r.pct! > 0), down = safe.filter((r) => r.pct! < 0), half = FITS / 2;
  return [...up.slice(0, Math.max(half, FITS - down.length)), ...down.slice(0, Math.max(half, FITS - up.length))].map((r) => r.product.id);
}

/** In the picture: what rose first, the biggest change on top. The staples keep their own order. */
export const arrange = (kind: PostKind, rows: PostRow[]) =>
  kind === "staples" ? rows : [...rows.filter((r) => r.pct! > 0), ...rows.filter((r) => r.pct! < 0)];

export const titleOf = ({ kind, rows }: Post) => {
  if (kind === "staples") return "নিত্যপণ্যের দাম";
  const up = rows.some((r) => r.pct! > 0), down = rows.some((r) => r.pct! < 0);
  return up && down ? "কোনটা বাড়ল, কোনটা কমল" : up ? "যেগুলোর দাম বাড়ল" : "যেগুলোর দাম কমল";
};
export const changeText = (pct: number | null) => pct ? `${num(Math.abs(pct))}% ${pct > 0 ? "বেড়েছে" : "কমেছে"}` : "";

/** A price from another day than the picture's says so, and so does a corrected one. */
export const dayNote = (post: Post, price: GovSummary) =>
  `${price.on_date === post.day ? "" : `, ${dayLabel(price.on_date)}`}${price.fixed ? `, ${FIXED}` : ""}`;

/** The words to put above the picture. */
export function captionOf(post: Post, link: string) {
  const line = ({ product, price, pct }: PostRow) => `• ${product.name_bn}: ${takaRange(price.low, price.high)}/${price.unit_bn}${dayNote(post, price)}${pct ? ` (${changeText(pct)})` : ""}`;
  return [
    `${titleOf(post)}, ${post.place}, ${dateLabel(post.day)}`, "",
    ...post.rows.map(line), "",
    `${post.rows.some((r) => r.pct) ? "বদল আগের সপ্তাহের তুলনায়। " : ""}সূত্র: কৃষি বিপণন অধিদপ্তরের খুচরা দাম।`,
    `আপনার জেলার দাম দেখুন: ${link}`,
  ].join("\n");
}
