"use client";

import { type Post, changeText, dayNote, titleOf } from "./daily-post";
import { dateLabel, takaRange } from "./format";
import { svgImage } from "./share-card";
import { TINT } from "./tint";

// 4:5, the tallest that Facebook shows whole.
const W = 1080, H = 1350, EDGE = 56;
const INK = "#14211b", SOFT = "#55645b", GREEN = "#0f7a52", UP = "#a8231b", DOWN = "#0d4f37";

/** Drawn in the browser, like the picture of one price (lib/share-card.ts), because it joins Bangla letters correctly. */
export async function drawPost(post: Post, host: string): Promise<Blob> {
  const [logo, ...pictures] = await Promise.all([svgImage("/icon.svg"), ...post.rows.map((r) => svgImage(`/products/${r.product.picture}.svg`))]);
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext("2d")!;
  const family = getComputedStyle(document.body).fontFamily;
  const box = (x: number, y: number, w: number, h: number, r: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  /** Made smaller until it fits. */
  const text = (s: string, x: number, y: number, size: number, weight: number, color: string, max: number, align: CanvasTextAlign = "left") => {
    do c.font = `${weight} ${size}px ${family}`; while (c.measureText(s).width > max && (size -= 2) > 20);
    c.fillStyle = color; c.textAlign = align; c.fillText(s, x, y);
    return c.measureText(s).width;
  };

  c.fillStyle = GREEN; c.fillRect(0, 0, W, H);
  c.drawImage(logo, EDGE, 44, 72, 72);
  text("বাজার মনিটর", EDGE + 92, 95, 42, 700, "#ffffff", 500);
  text(dateLabel(post.day), W - EDGE, 95, 36, 500, "#ffffff", 400, "right");
  text(titleOf(post), EDGE, 212, 76, 800, "#ffffff", W - 2 * EDGE);
  text(`${post.place} · সরকারি খুচরা দাম`, EDGE, 270, 38, 500, "#d5ecdf", W - 2 * EDGE);

  // Few rows get more room each, but never so much that they look lost.
  const top = 306, bottom = H - 92, row = Math.min((bottom - top) / post.rows.length, 170), used = row * post.rows.length;
  box(EDGE - 16, top, W - 2 * EDGE + 32, used, 40, "#ffffff");
  post.rows.forEach(({ product, price, pct }, i) => {
    const y = top + i * row, middle = y + row / 2, tile = Math.min(row - 24, 104), left = EDGE + 12;
    if (i) { c.fillStyle = "#e6ebe8"; c.fillRect(left, y, W - 2 * left, 2); }
    box(left, middle - tile / 2, tile, tile, 24, TINT[product.category_id] ?? "#edf1ee");
    c.drawImage(pictures[i], left + tile * 0.12, middle - tile * 0.38, tile * 0.76, tile * 0.76);
    const right = W - left, start = left + tile + 24;
    const wide = Math.max(
      text(takaRange(price.low, price.high), right, middle + (pct ? 2 : 16), 48, 700, INK, 400, "right"),
      pct ? text(changeText(pct), right, middle + 42, 32, 600, pct > 0 ? UP : DOWN, 400, "right") : 0);
    text(product.name_bn, start, middle + 2, 44, 600, INK, right - wide - start - 24);
    text(`প্রতি ${price.unit_bn}${dayNote(post, price)}`, start, middle + 42, 30, 500, SOFT, right - wide - start - 24);
  });

  const foot = Math.max(top + used + 56, H - 36);
  text(`${post.rows.some((r) => r.pct) ? "বদল আগের সপ্তাহের তুলনায়। " : ""}সূত্র: কৃষি বিপণন অধিদপ্তর`, EDGE, foot, 30, 500, "#d5ecdf", 640);
  text(host, W - EDGE, foot, 34, 700, "#ffffff", 340, "right");
  return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error("no image"))), "image/png"));
}
