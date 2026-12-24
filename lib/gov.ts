import "server-only";
import { cacheLife } from "next/cache";
import { addDays, dhakaToday } from "./format";
import { GOV_DISTRICTS, newestOfEach, readGovRows } from "./gov-prices";
import type { GovPrices } from "./types";

/** Where a person can check the same prices. */
export const GOV_PAGE = "https://moa-services.com/market-directory/market-daily-price-report";
const API = "https://moa-services.com/agri-service/crop-price-info/reports/price-report";

// The ministry's terms do not clearly allow showing its prices elsewhere, so a published site leaves them out
// until GOV_PRICES=on is set. On your own computer (npm run dev) they are always there.
const enabled = process.env.NODE_ENV !== "production" || process.env.GOV_PRICES === "on";

/** Official retail prices in a district, or the national average. Null when switched off. */
export const govPrices = async (district: string | null): Promise<GovPrices | null> =>
  enabled ? load(district, dhakaToday()) : null;

// Asked once an hour at most for each district, however many people visit.
async function load(district: string | null, today: string): Promise<GovPrices> {
  "use cache";
  try {
    const prices = district ? await fromDistrict(GOV_DISTRICTS[district], today) : await average();
    cacheLife({ stale: 300, revalidate: 3600, expire: 86400 });
    return { prices, failed: false };
  } catch (e) {
    console.error("Official prices could not be loaded:", e);
    cacheLife({ stale: 60, revalidate: 300, expire: 600 });
    return { prices: [], failed: true };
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
