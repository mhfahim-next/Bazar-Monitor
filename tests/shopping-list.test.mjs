// The shopping list: the link it is shared with, and which price it counts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { MAX_ITEMS, buildPriceBook, decodeList, encodeList, listRows, listTotal, priceKey } from "../lib/shopping-list.ts";

const products = [
  { id: "alu", unit_bn: "কেজি", units: ["কেজি"] },
  { id: "kacha-morich", unit_bn: "কেজি", units: ["কেজি"] },
  { id: "lau", unit_bn: "পিস", units: ["পিস", "কেজি"] },
];

test("a list survives the trip through a link", () => {
  const items = [{ id: "alu", unit: "কেজি", qty: 2 }, { id: "kacha-morich", unit: "কেজি", qty: 0.25 }, { id: "lau", unit: "কেজি", qty: 1.5 }];
  const url = new URL(`http://x/list?f=${encodeList(items, products)}`);
  assert.deepEqual(decodeList(url.searchParams.get("f"), products), items);
  assert.equal(encodeList([{ ...items[0], done: true }], products), "alu_2");
});

test("anything odd in a link is dropped", () => {
  const read = (text) => decodeList(text, products).map((i) => i.id);
  assert.deepEqual(read("nei_1,alu_0,alu_-2,alu_x,alu_101,alu,lau_1_বস্তা,<b>_1,,"), []);
  assert.deepEqual(read(undefined), []);
  assert.deepEqual(read(["alu_1"]), []);
  assert.deepEqual(decodeList("alu_1,alu_3", products), [{ id: "alu", unit: "কেজি", qty: 3 }]);
  assert.deepEqual(read(`${"x_1,".repeat(MAX_ITEMS)}alu_1`), []);
});

const buyers = (product_id, median, last_price = null, unit_bn = "কেজি") => ({ product_id, unit_bn, median, last_price });
const official = (product_id, low, high, unit_bn = "কেজি") => ({ product_id, unit_bn, low, high });

test("fresh buyers' prices win, then the official ones, then older ones, then the country's", () => {
  const price = (here, country = null) => buildPriceBook(products, here, country)[priceKey("alu", "কেজি")];
  const gov = [official("alu", 25, 30), official("alu", 28, 34)];
  assert.deepEqual(price({ buyers: [buyers("alu", 27)], official: gov }), { low: 27, high: 27, official: false, country: false });
  assert.deepEqual(price({ buyers: [buyers("alu", null, 22)], official: gov }), { low: 25, high: 34, official: true, country: false });
  assert.deepEqual(price({ buyers: [buyers("alu", null, 22)], official: [] }), { low: 22, high: 22, official: false, country: false });
  assert.deepEqual(price({ buyers: [], official: [] }, { buyers: [], official: gov }), { low: 25, high: 34, official: true, country: true });
  assert.equal(price({ buyers: [], official: [official("alu", 100, 120, "শত")] }), undefined);
});

test("the total is a range, and says what it leaves out", () => {
  const book = buildPriceBook(products, { buyers: [buyers("lau", 50, null, "পিস")], official: [official("alu", 25, 34)] }, null);
  const items = [{ id: "alu", unit: "কেজি", qty: 2 }, { id: "lau", unit: "পিস", qty: 1 }, { id: "kacha-morich", unit: "কেজি", qty: 1 }, { id: "gone", unit: "কেজি", qty: 1 }];
  const rows = listRows(items, products, book);
  assert.equal(rows.length, 3);
  assert.deepEqual(listTotal(rows), { low: 100, high: 118, unknown: 1 });
});

test("the fonts and logo that the shared picture needs are there", () => {
  for (const file of ["assets/fonts/anek-bangla.ttf", "assets/fonts/anek-latin.ttf", "public/logo-white.svg", "public/logo.svg"]) {
    assert.ok(existsSync(new URL(`../${file}`, import.meta.url)), file);
  }
});
