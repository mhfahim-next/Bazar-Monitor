export type District = { id: string; name_bn: string; name_en: string; division_bn: string };
export type Product = {
  id: string; name_bn: string; name_en: string; unit_bn: string; category_id: string; category_bn: string;
  /** Every unit it is sold in, the usual one (unit_bn) first. */
  units: string[];
  /** Whose file in public/products to show. */
  picture: string;
};
type Spread = { median: number; low: number; high: number; reports: number };
/** What a history chart draws. An official price has only a lowest and a highest. */
export type ChartDay = { day: string; low: number; high: number; median?: number; reports?: number; fixed?: true };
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
  /** Missing until 20261225000005_kinds.sql has run. */
  kind_bn?: string | null;
};
export type MyReport = RecentReport & { quantity: number; total_price: number };
/** A sort of one product, with the department's own number and name for it. */
export type Kind = { id: number; product_id: string; name_bn: string };
export type KindPrice = { kind: number; name_bn: string; median: number; reports: number };
export type PriceInput = {
  product: string; kind: number | null; unit: string; district: string; quantity: number; total: number; boughtOn: string; market: string;
};
export type MarketPrice = Spread & { market_name: string };
export type OfficialPrice = { product_id: string; unit_bn: string; low: number; high: number; on_date: string };
/** `fixed`: the admin corrected a typing mistake, so this is not what the department wrote. Wherever such a price is shown, that is said. */
type Fixed = { fixed?: true };
/** From the Department of Agricultural Marketing, under its own name for the good. */
export type GovPrice = OfficialPrice & { good: number; name: string } & Fixed;
/** A saved day. Each good is [its number, its unit's number, lowest, highest], with a 1 after that when the admin has checked an odd price and kept it, or a 2 when the admin has corrected it. */
export type GovDay = { on_date: string; goods: [number, number, number, number, (1 | 2)?][] };
/** An official price that is probably a typing mistake. here, country: the usual [lowest, highest] in the same place, and of all districts. chance: in percent. fixed: what the admin wrote instead. */
export type GovSuspect = {
  place: string; day: string; good: number; unit: number; low: number; high: number;
  here: [number, number] | null; country: [number, number] | null; chance: number; fixed?: [number, number] | null;
};
export type GovKey = [place: string, day: string, good: number, unit: number];
export type GovFix = [...GovKey, low: number, high: number];
/** The likeliest ones of `total`. unchecked: weeks the database has not looked through yet. */
export type GovReview = { total: number; unchecked: number; rows: GovSuspect[] };
export type GovStatus = {
  ran_at: string | null; error: string | null; first_day: string | null; last_day: string | null; days: number;
  /** Place-days never asked for yet. */
  waiting: number;
};
/** `before` holds older prices to compare with: of a week earlier, or of the day before. */
export type GovPrices = { prices: GovPrice[]; before: GovPrice[]; failed: boolean };
/** Every kind of a product together, from the cheapest to the dearest. */
export type GovSummary = OfficialPrice & { trend: GovTrend | null } & Fixed;
/** The middle price now and on an earlier day, counting only the kinds that have both. */
export type GovTrend = { now: number; before: number; since: string };

export type AdminReport = MyReport & { flags: number; usual: number | null; hidden: boolean };
export type AdminRequest = { key: string; name: string; people: number; last_on: string };
export type Message = { message: string; name: string; contact: string };
export type AdminMessage = { id: number; name: string | null; contact: string | null; message: string; sent_on: string };
export type AdminProduct = {
  id: string; name_bn: string; category_id: string; picture: string; active: boolean;
  unit_bn: string; typical: number; min_price: number; max_price: number;
};
export type NewProduct = {
  id: string; nameBn: string; nameEn: string; category: string; unit: string; typical: number; picture: string;
  otherUnit: string | null; otherTypical: number | null;
};

type Today = { visitors: number; views: number; reports: number; senders: number };
/** How full the database is, in bytes, and the years there are prices of. */
export type Storage = { total: number; gov: number; prices: number; visits: number; gov_years: number[]; price_years: number[] };
/** What waits for the admin, and today next to yesterday up to the same time. */
export type AdminOverview = { flagged: number; suspect: number; messages: number; requests: number; volunteers?: number; gov?: number; today: Today; yesterday: Today };
export type TrafficDay = { day: string; visitors: number; views: number; reports: number };
export type TrafficRow = { name: string; visitors: number; views: number };
export type TrafficKind = "paths" | "sources" | "devices" | "browsers" | "systems" | "countries" | "divisions" | "cities" | "chosen";
export type Traffic = Today & {
  newcomers: number; now: number; before: { visitors: number; views: number };
  days: TrafficDay[];
  /** Pages opened in each hour of the day, Dhaka time. */
  hours: number[];
  top: Partial<Record<TrafficKind, TrafficRow[]>>;
};
export type Sign = "abroad" | "price" | "districts" | "accounts" | "far" | "far_dhaka" | "burst" | "flags" | "history" | "no_origin";
/** A buyer's price with where it was sent from. The place is empty for prices older than this feature. */
export type AdminOrigin = MyReport & {
  usual: number | null; hidden: boolean; sent_at: string; sender: string | null; sender_reports: number;
  country: string | null; region_bn: string | null; city: string | null;
  device: string | null; browser: string | null; os: string | null; signs: Sign[]; score: number;
};

export type VolunteerStatus = "waiting" | "active" | "stopped";
/** `others`: how many more volunteers write down this market. */
export type VolunteerMarket = { id: number; district_id: string; name: string; others: number; today: number; last_on: string | null };
/** One district's official price of one good. */
export type GovPlace = GovPrice & { place: string };
/** One kind of a product, with the districts that have a price of it, cheapest first. */
export type GovKind = { good: number; name: string; unit_bn: string; rows: GovPlace[] };
/** new_password: the admin gave this password, so it is time to choose another. */
export type Volunteer = { name: string; district_id: string; status: VolunteerStatus; markets: VolunteerMarket[]; new_password?: boolean };
/** One volunteer's work in a month such as 2026-12. */
export type VolunteerMonth = { month: string; prices: number; days: number; markets: string[] };
/** `name` is null for somebody who did not agree to have it shown. */
export type VolunteerRank = { place: number; name: string | null; district_id: string; prices: number; days: number; me: boolean };
export type VolunteerBoard = { month: string; show_name: boolean; now: VolunteerRank[]; last: VolunteerRank[]; mine: VolunteerMonth[] };
/** Where the admin's phone hears of new volunteers: a topic on ntfy.sh, and what went wrong the last time. */
export type Notice = { topic: string; error: string | null };
export type NewVolunteer = { name: string; contact: string; district: string };
/** One line of a market's sheet. Without a total, the price written before is taken away. */
export type SheetRow = { product: string; unit: string; quantity: number; total: number | null };
export type Sheet = { mine: (SheetRow & { total: number })[]; last: { product: string; unit: string; price: number; day: string }[] };
export type AdminVolunteer = {
  user_id: string; name: string; contact: string; district_id: string; status: VolunteerStatus; joined_on: string;
  markets: { name: string; district_id: string }[]; week: number; total: number; hidden: number; last_on: string | null;
  /** This month and the last one, where they gave anything. */
  work: VolunteerMonth[];
};
