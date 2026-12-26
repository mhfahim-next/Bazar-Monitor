import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { TAGS, today } from "./cache";
import { govBefore, govDays, govLatest, govPlaces } from "./db";
import { addDays, dayNumber } from "./format";
import { GOV_DISTRICTS, GOV_GOODS, comparable, newestOfEach, readGovDay, readGovRows } from "./gov-prices";
import { COST_GOODS, type Cost, costOf, costSince } from "./household";
import type { ChartDay, GovKind, GovPrices } from "./types";

/** Where a person can check the same prices. */
export const GOV_PAGE = "https://moa-services.com/market-directory/market-daily-price-report";
const API = "https://moa-services.com/agri-service/crop-price-info/reports/price-report";

// The ministry's terms do not clearly allow showing its prices elsewhere, so a published site leaves them out
// until GOV_PRICES=on is set. On your own computer (npm run dev) they are always there.
export const showsOfficial = process.env.NODE_ENV !== "production" || process.env.GOV_PRICES === "on";

const NATIONAL = "all";

/** Official retail prices in a district, or the national average. Null when switched off. */
export async function govPrices(district: string | null): Promise<GovPrices | null> {
  if (!showsOfficial) return null;
  const place = district ?? NATIONAL;
  const [saved, weekAgo] = await Promise.all([govLatest(place), govBefore(place)]);
  // The database collects these itself. Until it has some for this place, the department's site is asked directly.
  if (!saved.length) return load(district, await today());
  const older = weekAgo.length ? weekAgo : saved.slice(1);
  return { prices: newestOfEach(saved.map(readGovDay)), before: newestOfEach(older.map(readGovDay)), failed: false };
}

/** The saved prices of one of the department's goods, oldest first. */
export const govHistory = async (district: string | null, good: number, days: number): Promise<ChartDay[]> =>
  showsOfficial ? (await govDays(district ?? NATIONAL, good, days)).flatMap(readGovDay).map((p) => ({ day: p.on_date, low: p.low, high: p.high, fixed: p.fixed })) : [];

/** A product's official price in every district, for each kind of it. */
export const govCompare = async (product: string): Promise<GovKind[]> =>
  showsOfficial && GOV_GOODS[product] ? comparable(await govPlaces(GOV_GOODS[product].map(([good]) => good))) : [];

/** What a family's month of groceries costs, month by month. Null when switched off, or before there are prices of two months. */
export async function householdCost(district: string | null): Promise<Cost | null> {
  "use cache";
  // It takes one question for each good, and a month's middle price hardly moves in a few hours.
  cacheLife({ stale: 300, revalidate: 10800, expire: 604800 }); cacheTag(TAGS.official);
  if (!showsOfficial) return null;
  const day = await today(), days = dayNumber(day) - dayNumber(costSince(day)) + 1;
  const all = async (place: string) => (await Promise.all(COST_GOODS.map((good) => govDays(place, good, days)))).flat().flatMap(readGovDay);
  const [here, country] = await Promise.all([district ? all(district) : null, all(NATIONAL)]);
  return costOf(here, country);
}

// Asked once an hour at most for each district, however many people visit.
async function load(district: string | null, day: string): Promise<GovPrices> {
  "use cache";
  try {
    const prices = district ? await fromDistrict(GOV_DISTRICTS[district], day) : await average();
    cacheLife({ stale: 300, revalidate: 3600, expire: 86400 });
    return { prices, before: [], failed: false };
  } catch (e) {
    console.error("Official prices could not be loaded:", e);
    cacheLife({ stale: 60, revalidate: 300, expire: 600 });
    return { prices: [], before: [], failed: true };
  }
}

async function ask(path: string, signal: AbortSignal, body?: object) {
  const res = await fetch(`${API}/${path}`, {
    signal, headers: { accept: "application/json", "content-type": "application/json" },
    ...(body && { method: "POST", body: JSON.stringify(body) }),
  });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  const { data } = await res.json();
  return Array.isArray(data) ? data : [];
}

const PATIENCE = 8000;
const LOOK_BACK = 8;

// Nothing is published on Fridays, Saturdays and holidays, and a day can be half filled in.
// So this goes back until it has two days with prices.
async function fromDistrict(id: number | undefined, today: string) {
  if (!id) return [];
  const signal = AbortSignal.timeout(PATIENCE);
  const days = [];
  for (let ago = 0; ago < LOOK_BACK && days.length < 2; ago++) {
    const day = addDays(today, -ago);
    const rows = readGovRows(await ask("market-daily-price-report", signal, {
      district_id: [id], price_type_id: ["Retail"], select_type: "Daily", price_date: day,
    }), day);
    if (rows.length) days.push(rows);
  }
  return newestOfEach(days);
}

async function average() {
  const rows = await ask("daily-price-scroll", AbortSignal.timeout(PATIENCE));
  return newestOfEach(rows.map((r) => readGovRows([r], r.price_date)));
}
