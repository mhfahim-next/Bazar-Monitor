export type District = { id: string; name_bn: string; name_en: string; division_bn: string };
export type Product = {
  id: string; name_bn: string; name_en: string; unit_bn: string; category_id: string; category_bn: string;
  /** Every unit it is sold in, the usual one (unit_bn) first. */
  units: string[];
  /** Whose file in public/products to show. */
  picture: string;
};
type Spread = { median: number; low: number; high: number; reports: number };
export type Overview = {
  product_id: string; unit_bn: string; median: number | null; low: number | null; high: number | null;
  reports: number; prev_median: number | null; last_price: number | null; last_on: string | null;
  prev_reports?: number;
};
export type DistrictPrice = Spread & { district_id: string };
export type HistoryDay = Spread & { day: string };
export type RecentReport = {
  id: number; product_id: string; district_id: string; market_name: string | null;
  unit_bn: string; unit_price: number; bought_on: string;
};
export type MyReport = RecentReport & { quantity: number; total_price: number };
export type PriceInput = {
  product: string; unit: string; district: string; quantity: number; total: number; boughtOn: string; market: string;
};
export type MarketPrice = Spread & { market_name: string };
export type OfficialPrice = { product_id: string; unit_bn: string; low: number; high: number; on_date: string };
/** From the Department of Agricultural Marketing, under its own name for the good. */
export type GovPrice = OfficialPrice & { name: string };
export type GovPrices = { prices: GovPrice[]; failed: boolean };
/** Every kind of a product together, from the cheapest to the dearest. */
export type GovSummary = OfficialPrice;

export type AdminReport = MyReport & { flags: number; usual: number | null; hidden: boolean };
export type AdminRequest = { key: string; name: string; people: number; last_on: string };
export type AdminProduct = {
  id: string; name_bn: string; category_id: string; picture: string; active: boolean;
  unit_bn: string; typical: number; min_price: number; max_price: number;
};
export type NewProduct = {
  id: string; nameBn: string; nameEn: string; category: string; unit: string; typical: number; picture: string;
  otherUnit: string | null; otherTypical: number | null;
};
