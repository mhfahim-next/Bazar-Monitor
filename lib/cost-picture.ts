"use client";

import { num, taka } from "./format";
import { svgImage } from "./share-card";

export type Bill = {
  month: string; place: string; people: number; own: boolean; now: number; diff: number; year: number | null;
  moved: { name: string; diff: number }[];
};

const S = 1080, EDGE = 60;
const INK = "#14211b", SOFT = "#55645b", GREEN = "#0f7a52", UP = "#a8231b", DOWN = "#0d4f37";
const words = (diff: number) => Math.abs(diff) < 1 ? "প্রায় একই" : `${taka(Math.abs(diff))} ${diff > 0 ? "বেশি" : "কম"}`;
const colour = (diff: number) => Math.abs(diff) < 1 ? SOFT : diff > 0 ? UP : DOWN;

/** Drawn in the browser, like the picture of one price (lib/share-card.ts), because it joins Bangla letters correctly. */
export async function drawCost(bill: Bill): Promise<Blob> {
  const logo = await svgImage("/icon.svg");
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const c = canvas.getContext("2d")!;
  const family = getComputedStyle(document.body).fontFamily;
  /** Made smaller until it fits. */
  const text = (s: string, x: number, y: number, size: number, weight: number, color: string, max: number, align: CanvasTextAlign = "left") => {
    do c.font = `${weight} ${size}px ${family}`; while (c.measureText(s).width > max && (size -= 2) > 20);
    c.fillStyle = color; c.textAlign = align; c.fillText(s, x, y);
  };

  c.fillStyle = GREEN; c.fillRect(0, 0, S, S);
  c.drawImage(logo, EDGE, 44, 76, 76);
  text("বাজার মনিটর", EDGE + 96, 98, 46, 700, "#ffffff", 440);
  text(bill.month, S - EDGE, 96, 38, 500, "#ffffff", 420, "right");

  c.fillStyle = "#ffffff"; c.beginPath(); c.roundRect(EDGE, 160, S - 2 * EDGE, 800, 48); c.fill();
  const left = EDGE + 56, right = S - left, wide = right - left;
  text("মাসের বাজার খরচ", left, 250, 60, 700, INK, wide);
  text(`${bill.place} · ${num(bill.people)} জনের সংসার${bill.own ? " · নিজের ফর্দ" : ""}`, left, 306, 38, 500, SOFT, wide);
  text(taka(bill.now), left, 484, 180, 800, GREEN, wide);
  text(`গত মাসের চেয়ে ${words(bill.diff)}`, left, 556, 42, 600, colour(bill.diff), wide);
  if (bill.year !== null) text(`গত বছরের এই মাসের চেয়ে ${words(bill.year)}`, left, 612, 42, 600, colour(bill.year), wide);
  c.fillStyle = "#e6ebe8"; c.fillRect(left, 650, wide, 3);
  bill.moved.forEach(({ name, diff }, i) => {
    const y = 716 + i * 62;
    text(name, left, y, 42, 500, INK, wide * 0.55);
    text(words(diff), right, y, 42, 700, colour(diff), wide * 0.42, "right");
  });
  text("সূত্র: কৃষি বিপণন অধিদপ্তরের খুচরা দাম", EDGE, 1028, 32, 500, "#d5ecdf", 560);
  text(location.host, S - EDGE, 1028, 36, 700, "#ffffff", 370, "right");
  return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error("no image"))), "image/png"));
}
