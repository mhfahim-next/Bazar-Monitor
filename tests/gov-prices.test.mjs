// Reading the official price list. No network: the rows below have the shape the department's site sends.
import { test } from "node:test";
import assert from "node:assert/strict";
import { GOV_DISTRICTS, GOV_GOODS, newestOfEach, readGovRows, summarise } from "../lib/gov-prices.ts";
import { freshDb } from "./helpers.mjs";

const row = (commodity_id, low, high, unit_retail = 2) => ({ commodity_id, unit_retail, r_lowestPrice: low, r_highestPrice: high });

test("every matched product and district exists, and no official good is used twice", async () => {
  const db = await freshDb();
  const ids = async (t) => (await db.query(`select id from public.${t}`)).rows.map((r) => r.id).sort();
  const products = await ids("products");
  assert.deepEqual(Object.keys(GOV_GOODS).filter((id) => !products.includes(id)), []);
  assert.deepEqual(Object.keys(GOV_DISTRICTS).sort(), await ids("districts"));
  assert.equal(new Set(Object.values(GOV_DISTRICTS)).size, 64);
  const goods = Object.values(GOV_GOODS).flat().map(([id]) => id);
  assert.equal(new Set(goods).size, goods.length);
});

test("prices are kept exactly as published, in the department's unit", () => {
  assert.deepEqual(readGovRows([row(897, "165", "175.50"), row(682, "42", "45", 5)], "2026-12-24"), [
    { good: 897, product_id: "pangash", name: "পাংগাস- ছোট", unit_bn: "কেজি", low: 165, high: 175.5, on_date: "2026-12-24" },
    { good: 682, product_id: "dim", name: "ডিম ফার্ম- লাল", unit_bn: "হালি", low: 42, high: 45, on_date: "2026-12-24" },
  ]);
  // The national average has other field names and no unit.
  const [avg] = readGovRows([{ commodity_id: 818, a_r_lowestPrice: "190.10", a_r_howestPrice: "192.00" }], "2026-12-24");
  assert.deepEqual([avg.product_id, avg.unit_bn, avg.low, avg.high], ["soyabin-tel", "লিটার", 190.1, 192]);
});

test("typing mistakes, empty prices and unknown goods are left out", () => {
  const bad = [row(905, "11600", "245"), row(898, "1400", "22000"), row(897, "0", "0"), row(897, null, null),
    row(865, "20", "22"), row(897, "150", "160", 99)];
  assert.deepEqual(readGovRows(bad, "2026-12-24"), []);
  assert.equal(readGovRows([row(939, "220", "1550")], "2026-12-24").length, 1); // dates do vary that much
});

test("each good keeps its newest price", () => {
  const days = [readGovRows([row(897, "165", "175")], "2026-12-24"), readGovRows([row(896, "190", "200"), row(897, "1", "2")], "2026-12-23")];
  assert.deepEqual(newestOfEach(days).map((p) => [p.name.normalize("NFC"), p.low, p.on_date]),
    [["পাংগাস- ছোট", 165, "2026-12-24"], ["পাংগাস- বড়".normalize("NFC"), 190, "2026-12-23"]]);
});

test("the arrow compares only kinds that have an earlier price", () => {
  const now = newestOfEach([readGovRows([row(897, "160", "180"), row(896, "300", "320"), row(682, "42", "44", 5)], "2026-12-24")]);
  const before = newestOfEach([readGovRows([row(897, "140", "160"), row(682, "42", "44", 5)], "2026-12-17")]);
  const usual = new Map([["pangash", "কেজি"], ["dim", "হালি"]]);
  const trend = (old) => Object.fromEntries(summarise(now, usual, old).map((l) => [l.product_id, l.trend]));
  assert.deepEqual(trend(before), {
    pangash: { now: 170, before: 150, since: "2026-12-17" }, dim: { now: 43, before: 43, since: "2026-12-17" },
  });
  // The same day again, or nothing earlier: no arrow at all.
  assert.deepEqual(trend(now), { pangash: null, dim: null });
  assert.deepEqual(trend([]), { pangash: null, dim: null });
});

test("the list shows cheapest to dearest and never mixes units", () => {
  const prices = newestOfEach([readGovRows([row(897, "165", "175"), row(896, "190", "200"), row(969, "30", "35"), row(1011, "40", "45", 4), row(985, "38", "40")], "2026-12-24")]);
  const lines = summarise(prices, new Map([["pangash", "কেজি"], ["badhakopi", "পিস"], ["lal-shak", "আঁটি"]]));
  assert.deepEqual(lines.map((l) => [l.product_id, l.unit_bn, l.low, l.high]).sort(), [
    ["badhakopi", "পিস", 40, 45], ["lal-shak", "কেজি", 38, 40], ["pangash", "কেজি", 165, 200],
  ]);
});
