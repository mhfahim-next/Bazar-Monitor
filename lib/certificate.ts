"use client";

import { monthLabel, num } from "./format";
import { svgImage } from "./share-card";
import type { VolunteerMonth } from "./types";

const W = 1600, H = 1130, GREEN = "#0f7a52", INK = "#14211b", SOFT = "#55645b";

/** A volunteer's certificate for one month. Drawn in the browser, which joins Bangla letters correctly. */
export async function drawCertificate(name: string, work: VolunteerMonth): Promise<Blob> {
  const logo = await svgImage("/icon.svg");
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext("2d")!;
  const family = getComputedStyle(document.body).fontFamily;
  /** Centred, and made smaller until it fits. */
  const line = (s: string, y: number, size: number, weight: number, color: string, max = 1240) => {
    do c.font = `${weight} ${size}px ${family}`; while (c.measureText(s).width > max && (size -= 2) > 20);
    c.fillStyle = color; c.textAlign = "center"; c.fillText(s, W / 2, y);
  };

  c.fillStyle = GREEN; c.fillRect(0, 0, W, H);
  c.fillStyle = "#ffffff"; c.beginPath(); c.roundRect(36, 36, W - 72, H - 72, 40); c.fill();
  c.strokeStyle = "#cfe3d8"; c.lineWidth = 3; c.beginPath(); c.roundRect(64, 64, W - 128, H - 128, 26); c.stroke();
  c.drawImage(logo, W / 2 - 52, 112, 104, 104);
  line("বাজার মনিটর", 272, 42, 700, GREEN);
  line("কৃতজ্ঞতাপত্র", 398, 96, 800, INK);
  line("এই কৃতজ্ঞতাপত্র দেওয়া হলো", 476, 36, 500, SOFT);
  line(name, 590, 92, 800, GREEN);
  c.fillStyle = "#cfe3d8"; c.fillRect(W / 2 - 330, 626, 660, 3);
  line(`${monthLabel(work.month)} মাসে স্বেচ্ছায় ${num(work.days)} দিন বাজারে গিয়ে`, 706, 42, 500, INK);
  line(`${num(work.prices)}টি দাম সবার জন্য লিখে দেওয়ায়`, 768, 42, 500, INK);
  line("এতে মানুষ দাম জেনে বাজারে যেতে পারেন। আপনাকে ধন্যবাদ।", 846, 36, 500, SOFT);
  const shown = work.markets.slice(0, 3).join(", "), more = work.markets.length - 3;
  line(`বাজার: ${shown}${more > 0 ? ` ও আরও ${num(more)}টি` : ""}`, 932, 34, 600, INK);
  line("বাজার মনিটর একটি স্বেচ্ছাসেবী উদ্যোগ। এটি সরকারি সনদ নয়।", 1012, 28, 500, SOFT);
  return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error("no image"))), "image/png"));
}
