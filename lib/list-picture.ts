import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { num, takaRange } from "./format";
import { type ListRow, listTotal } from "./shopping-list";
import { textPath } from "./text-path";
import { TINT } from "./tint";
import { quantityLabel } from "./units";

const GREEN = "#0f7a52", INK = "#101915", GREY = "#5a675f", LINE = "#e6ebe7";

const picture = async (file: string) =>
  `data:image/svg+xml;base64,${(await readFile(join(process.cwd(), "public", file))).toString("base64")}`;

const image = async (file: string, x: number, y: number, w: number, h: number) =>
  `<image href="${await picture(file)}" x="${x}" y="${y}" width="${w}" height="${h}"/>`;

const box = (x: number, y: number, w: number, h: number, r: number, fill: string) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;

const png = (w: number, h: number, body: string[]) =>
  sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${box(0, 0, w, h, 0, GREEN)}${body.join("")}</svg>`))
    .png({ palette: true }).toBuffer();

/** Rows of goods with their picture, amount and cost, from `top` down. */
const drawRows = async (rows: ListRow[], x: number, top: number, w: number, step: number) =>
  (await Promise.all(rows.map(async ({ item, product: p, price }, i) => {
    const y = top + i * step, tile = step * 0.76, middle = y + step / 2, size = step * 0.4;
    return [
      i ? `<path d="M${x} ${y}h${w}" stroke="${LINE}" stroke-width="2"/>` : "",
      box(x, middle - tile / 2, tile, tile, tile * 0.24, TINT[p.category_id] ?? "#edf1ee"),
      await image(`products/${p.picture}.svg`, x + tile * 0.13, middle - tile * 0.37, tile * 0.74, tile * 0.74),
      textPath(p.name_bn, { x: x + tile + step * 0.24, y: middle - step * 0.05, size, weight: 700, fill: INK, max: w * 0.5 }),
      textPath(quantityLabel(item.qty, item.unit), { x: x + tile + step * 0.24, y: middle + step * 0.33, size: size * 0.72, fill: GREY }),
      textPath(price ? takaRange(price.low * item.qty, price.high * item.qty) : "দাম জানা নেই",
        { x: x + w, y: middle + size * 0.32, size: price ? size * 1.05 : size * 0.74, weight: price ? 700 : 500, fill: price ? INK : GREY, align: "right", max: w * 0.34 }),
    ].join("");
  }))).join("");

type Picture = { rows: ListRow[]; place: string; day: string };

const totalText = (rows: ListRow[]) => {
  const { low, high, unknown } = listTotal(rows);
  return { total: unknown === rows.length ? "–" : takaRange(low, high), note: unknown && unknown < rows.length ? `${num(unknown)}টির দাম ধরা হয়নি` : "" };
};

const WIDE_ROWS = 5;

/** 1200 x 630: what Facebook, WhatsApp and Messenger show under a shared link. */
export async function widePicture({ rows, place, day }: Picture) {
  // One more fits in place of the line that says how many are left.
  const shown = rows.length <= WIDE_ROWS + 1 ? rows : rows.slice(0, WIDE_ROWS);
  const left = rows.length - shown.length;
  const { total, note } = totalText(rows);
  return png(1200, 630, [
    await image("logo-white.svg", 48, 48, 345, 60),
    textPath("বাজারের ফর্দ", { x: 56, y: 236, size: 76, weight: 800, fill: "#fff", max: 420 }),
    textPath(`${num(rows.length)}টি পণ্য, ${place}`, { x: 56, y: 290, size: 34, fill: "#d5eee2", max: 420 }),
    textPath("আনুমানিক মোট", { x: 56, y: 424, size: 34, fill: "#d5eee2" }),
    textPath(total, { x: 56, y: 504, size: 84, weight: 800, fill: "#fff", max: 420 }),
    textPath([day, note].filter(Boolean).join(", "), { x: 56, y: 568, size: 28, fill: "#d5eee2", max: 420 }),
    box(520, 40, 640, 550, 36, "#fff"),
    await drawRows(shown, 556, 58, 568, left ? 90 : Math.min(108, 514 / shown.length)),
    left ? textPath(`আরও ${num(left)}টি পণ্য`, { x: 840, y: 556, size: 32, weight: 600, fill: GREEN, align: "center" }) : "",
  ]);
}

/** 1080 wide and as tall as the list: for sending to whoever goes to the market. */
export async function tallPicture({ rows, place, day }: Picture) {
  const step = 116, top = 268, card = rows.length * step + 40, h = Math.max(1080, top + card + 250);
  const { total, note } = totalText(rows);
  return png(1080, h, [
    await image("logo-white.svg", 52, 52, 368, 64),
    textPath(day, { x: 1020, y: 100, size: 36, fill: "#d5eee2", align: "right" }),
    textPath("বাজারের ফর্দ", { x: 60, y: 212, size: 72, weight: 800, fill: "#fff" }),
    textPath(place, { x: 1020, y: 208, size: 42, weight: 600, fill: "#fff", align: "right", max: 420 }),
    box(48, top, 984, h - top - 210, 44, "#fff"),
    await drawRows(rows, 88, top + 20, 904, step),
    textPath("আনুমানিক মোট", { x: 60, y: h - 104, size: 44, weight: 600, fill: "#fff" }),
    textPath(note || `${num(rows.length)}টি পণ্য`, { x: 60, y: h - 54, size: 32, fill: "#d5eee2" }),
    textPath(total, { x: 1020, y: h - 66, size: 96, weight: 800, fill: "#fff", align: "right", max: 600 }),
  ]);
}
