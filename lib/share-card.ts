"use client";

import { TINT } from "./tint";

export type Card = {
  name: string; picture: string; category: string; place: string; price: string; unit: string; day: string;
  /** e.g. "১২% বেড়েছে, আগের সপ্তাহের চেয়ে" */
  change: string | null; up: boolean;
};

const S = 1080;

// Some browsers draw an SVG without its own width and height as nothing at all.
export async function svgImage(src: string) {
  const svg = (await (await fetch(src)).text()).replace(/<svg /, '<svg width="512" height="512" ');
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Drawn in the browser because it joins Bangla letters correctly; server-side image tools mostly do not. */
export async function drawCard(card: Card): Promise<Blob> {
  const [product, logo] = await Promise.all([svgImage(`/products/${card.picture}.svg`), svgImage("/icon.svg")]);
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const c = canvas.getContext("2d")!;
  const family = getComputedStyle(document.body).fontFamily;
  const font = (size: number, weight: number) => { c.font = `${weight} ${size}px ${family}`; };
  const box = (x: number, y: number, w: number, h: number, r: number, fill: string) => {
    c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill();
  };
  /** Centred, and made smaller until it fits. */
  const line = (text: string, y: number, size: number, weight: number, color: string, max = 880) => {
    do font(size, weight); while (c.measureText(text).width > max && (size -= 4) > 24);
    c.fillStyle = color; c.textAlign = "center"; c.fillText(text, S / 2, y);
  };

  c.fillStyle = "#0f7a52"; c.fillRect(0, 0, S, S);
  c.drawImage(logo, 60, 44, 76, 76);
  c.textAlign = "left"; c.fillStyle = "#ffffff"; font(46, 700); c.fillText("বাজার মনিটর", 156, 98);
  c.textAlign = "right"; font(36, 500); c.fillText(card.day, S - 60, 96);

  box(60, 160, S - 120, 800, 48, "#ffffff");
  box(S / 2 - 150, 205, 300, 300, 56, TINT[card.category] ?? "#edf1ee");
  c.drawImage(product, S / 2 - 112, 243, 224, 224);
  line(`${card.place}, ${card.name}`, 600, 68, 700, "#14211b");
  line(card.price, 780, 190, 800, "#0f7a52");
  line(`প্রতি ${card.unit}`, 845, 46, 500, "#55645b");
  if (card.change) line(card.change, 918, 42, 600, card.up ? "#a8231b" : "#0d4f37");
  line(`ক্রেতাদের দেওয়া দাম · ${location.host}`, 1028, 36, 500, "#ffffff");
  return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error("no image"))), "image/png"));
}
