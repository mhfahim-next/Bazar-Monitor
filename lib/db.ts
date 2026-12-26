import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { cookies, headers } from "next/headers";
import { connection } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { FRESH, GOV, LISTS, TAGS } from "./cache";
import { ADMIN_COOKIE, DISTRICT_COOKIE, SUPABASE_KEY, SUPABASE_URL, VISITOR_COOKIE, VOLUNTEER_COOKIE, isDemo } from "./config";
import type {
  AdminMessage, AdminProduct, AdminReport, AdminRequest, District, DistrictPrice, GovDay, GovFix, GovKey, GovReview, GovStatus, HistoryDay, Kind, KindPrice, MarketPrice, Message, MyReport, NewProduct, OfficialPrice,
  AdminOrigin, AdminOverview, AdminVolunteer, NewVolunteer, Notice, Overview, PriceInput, Product, RecentReport, Sheet, SheetRow, Storage, Traffic, Volunteer, VolunteerBoard, VolunteerMonth, VolunteerStatus,
} from "./types";
import type { MyWork } from "./badges";
import type { Buyers } from "./deal";
import { GOV_GOOD_IDS } from "./gov-prices";
import { ALL_RANGES } from "./history";
import { SITE_CLOSED } from "./hosts";
import { MOST } from "./my-spending";
import { readOrigin, type Origin } from "./visit-info";

type Args = Record<string, unknown>;

// Loaded on demand so the local database never ends up in a build that uses Supabase.
const localRpc = async (fn: string, args: Args, user: string | null) =>
  (await import("./local-db")).localRpc(fn, args, user);

async function publicRpc<T>(fn: string, args: Args = {}): Promise<T[]> {
  if (isDemo) return (await localRpc(fn, args, null)) as T[];
  const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });
  const { data, error } = await supabase.rpc(fn, args);
  // PGRST202: the function is not there yet, so a newer migration has not run. The rest of the page still works.
  if (error?.code === "PGRST202") return [];
  if (error) throw new Error(`${fn}: ${error.message}`);
  return data as T[];
}

const DEVICE_COOKIE = "bazar_device";

/** Runs a function as the person making the request. Call from server actions only. */
async function userRpc(fn: string, args: Args, createDevice = false): Promise<unknown> {
  const jar = await cookies();
  if (isDemo) {
    let device = jar.get(DEVICE_COOKIE)?.value;
    if (!device && createDevice) {
      device = crypto.randomUUID();
      jar.set(DEVICE_COOKIE, device, { httpOnly: true, sameSite: "lax", maxAge: 31536000, path: "/" });
    }
    if (!device) return null;
    return localRpc(fn, args, device);
  }
  return sessionRpc(fn, args);
}

/** Whether this device has an account yet. It only looks at the cookie's name, so it is quick and proves nothing. */
export const hasDevice = async () =>
  (await cookies()).getAll().some(({ name }) => isDemo ? name === DEVICE_COOKIE : /^sb-.+-auth-token/.test(name));

/** Null when nobody is signed in. `cookie` picks which of the two sessions to use. */
async function sessionRpc(fn: string, args: Args, cookie?: string): Promise<unknown> {
  const jar = await cookies();
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    ...(cookie && { cookieOptions: { name: cookie } }),
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (all) => all.forEach(({ name, value, options }) => jar.set(name, value, options)),
    },
  });
  const { data } = await supabase.auth.getClaims();
  if (!data) return null;
  const result = await supabase.rpc(fn, args);
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

// Set up by supabase/local/demo_data.sql. Never reachable in a real build.
const LOCAL_ADMIN = "00000000-0000-4000-8000-000000000001";

/** Runs a function as the signed-in admin. The database itself checks that the account is one. */
async function adminRpc(fn: string, args: Args = {}): Promise<unknown> {
  if (isDemo && process.env.NODE_ENV === "production") throw new Error("NOT_ADMIN");
  const data = isDemo ? await localRpc(fn, args, LOCAL_ADMIN) : await sessionRpc(fn, args, ADMIN_COOKIE);
  if (data === null) throw new Error("NOT_ADMIN");
  return data;
}

const LOCAL_VOLUNTEER = "00000000-0000-4000-8000-000000000004";

/** Runs a function as the signed-in volunteer. The database itself checks that an admin has let them in. */
async function volunteerRpc(fn: string, args: Args = {}): Promise<unknown> {
  if (isDemo && process.env.NODE_ENV === "production") throw new Error("NOT_SIGNED_IN");
  const data = isDemo ? await localRpc(fn, args, LOCAL_VOLUNTEER) : await sessionRpc(fn, args, VOLUNTEER_COOKIE);
  if (data === null) throw new Error("NOT_SIGNED_IN");
  return data;
}

// What is the same for everyone is kept for a while (lib/cache.ts), so a page does not wait for the database each time.
// Read searchParams, params or cookies before calling these: otherwise "next build" asks the database too.
export async function listDistricts() {
  "use cache";
  cacheLife(LISTS); cacheTag(TAGS.lists);
  return publicRpc<District>("list_districts");
}
export async function listProducts() {
  "use cache";
  cacheLife(LISTS); cacheTag(TAGS.lists);
  return (await publicRpc<Product & { other_units?: string[] }>("list_products"))
    .map(({ other_units, ...p }): Product => ({ ...p, units: [p.unit_bn, ...(other_units ?? [])], picture: p.picture ?? p.id }));
}

// Before 20261224000003_units.sql has run, rows carry no unit: they are in the product's usual one.
async function withUnit<T extends { product_id: string; unit_bn: string }>(rows: T[]): Promise<T[]> {
  if (rows.every((r) => r.unit_bn)) return rows;
  const usual = new Map((await listProducts()).map((p) => [p.id, p.unit_bn]));
  return rows.map((r) => ({ ...r, unit_bn: r.unit_bn ?? usual.get(r.product_id) ?? "" }));
}
/** The usual unit is the database's default, so only another one is sent. */
const unitArg = async (product: string, unit: string) =>
  (await listProducts()).find((p) => p.id === product)?.unit_bn === unit ? {} : { p_unit: unit };

export async function priceOverview(district: string | null, days = 7) {
  "use cache";
  cacheLife(FRESH); cacheTag(TAGS.prices);
  return withUnit(await publicRpc<Overview>("price_overview", { p_district: district, p_days: days }));
}
export async function districtPrices(product: string, unit: string, days = 7) {
  "use cache";
  cacheLife(FRESH); cacheTag(TAGS.prices);
  return publicRpc<DistrictPrice>("district_prices", { p_product: product, p_days: days, ...(await unitArg(product, unit)) });
}
export async function priceHistory(product: string, unit: string, district: string | null, days: number) {
  "use cache";
  cacheLife(FRESH); cacheTag(TAGS.prices);
  return publicRpc<HistoryDay>("price_history", {
    p_product: product, p_district: district, p_days: days, ...(await unitArg(product, unit)),
  });
}
export async function recentReports(product: string | null, district: string | null, limit = 10) {
  "use cache";
  cacheLife(FRESH); cacheTag(TAGS.prices);
  return withUnit(await publicRpc<RecentReport>("recent_reports", { p_product: product, p_district: district, p_limit: limit }));
}

/** Which lengths of price history to offer: all of them until the admin has chosen. */
export async function historyRanges() {
  "use cache";
  cacheLife(LISTS); cacheTag(TAGS.lists);
  const chosen = (await publicRpc<{ days: number }>("history_ranges")).map((r) => r.days);
  return chosen.length ? chosen : ALL_RANGES;
}

/** Empty until 20261225000005_kinds.sql has run: the form then does not ask for a kind. */
export async function listKinds() {
  "use cache";
  cacheLife(LISTS); cacheTag(TAGS.lists);
  return publicRpc<Kind>("list_kinds");
}
export async function kindPrices(product: string, unit: string, district: string | null, days = 30) {
  "use cache";
  cacheLife(FRESH); cacheTag(TAGS.prices);
  return publicRpc<KindPrice>("kind_prices", { p_product: product, p_district: district, p_days: days, p_unit: unit });
}
export async function marketPrices(product: string, unit: string, district: string, days = 30) {
  "use cache";
  cacheLife(FRESH); cacheTag(TAGS.prices);
  return publicRpc<MarketPrice>("market_prices", { p_product: product, p_district: district, p_days: days, p_unit: unit });
}
export const listMarkets = async (district: string) =>
  (await publicRpc<{ market_name: string }>("list_markets", { p_district: district })).map((m) => m.market_name);
export async function officialLatest(product: string | null = null) {
  "use cache";
  cacheLife(GOV); cacheTag(TAGS.official);
  return publicRpc<OfficialPrice>("official_latest", { p_product: product });
}

export async function govLatest(place: string) {
  "use cache";
  cacheLife(GOV); cacheTag(TAGS.official);
  return publicRpc<GovDay>("gov_latest", { p_place: place });
}
/** About a week before the newest prices. Empty until 20261225000004_gov_before.sql has run. */
export async function govBefore(place: string) {
  "use cache";
  cacheLife(GOV); cacheTag(TAGS.official);
  return publicRpc<GovDay>("gov_before", { p_place: place });
}
export async function govDays(place: string, good: number, days: number) {
  "use cache";
  cacheLife(GOV); cacheTag(TAGS.official);
  return publicRpc<GovDay>("gov_history", { p_place: place, p_good: good, p_days: days });
}
/** The kinds of one product in every district. Empty until 20261226000007_volunteers_and_map.sql has run. */
export async function govPlaces(goods: number[]) {
  "use cache";
  cacheLife(GOV); cacheTag(TAGS.official);
  return publicRpc<GovDay & { place: string }>("gov_places", { p_goods: goods });
}
/** For the admin, so always as it is now. Undefined until 20261225000002_gov_prices.sql has run. */
export const govStatus = async () => {
  await connection();
  return (await publicRpc<GovStatus>("gov_status"))[0];
};

export const submitPrice = async (p: PriceInput) => {
  const id = await userRpc("submit_price", {
    p_product: p.product, p_district: p.district, p_quantity: p.quantity, p_total: p.total,
    p_bought_on: p.boughtOn, p_market: p.market, ...(p.kind !== null && { p_kind: p.kind }), ...(await unitArg(p.product, p.unit)),
  }, true);
  if (id === null) throw new Error("NOT_SIGNED_IN");
  // The local database answers with a row, Supabase with the number itself.
  const report = typeof id === "object" ? (id as { submit_price: number }[])[0].submit_price : (id as number);
  await recordOrigin(report);
  return report;
};

/** Both undefined until 20261226000010_my_prices.sql has run. */
async function extra<T>(fn: string, args: Args = {}): Promise<T | undefined> {
  try {
    return ((await userRpc(fn, args)) as { data: T }[] | null)?.[0]?.data;
  } catch (e) {
    if (!(e as Error).message.includes("Could not find the function")) console.error(`${fn}:`, (e as Error).message);
  }
}
/** What others paid for the same thing as this price of the person asking. */
export const comparePrice = (report: number) => extra<{ buyers: Buyers | null; first: boolean }>("compare_price", { p_id: report });
/** What this person's badges are counted from. */
export const myWork = () => extra<MyWork>("my_work");

const originArgs = (o: Origin) => ({
  p_device: o.device, p_browser: o.browser, p_os: o.os, p_country: o.country, p_region: o.region, p_city: o.city,
});
/** This browser's number, if it has a proper one. */
export const visitorId = async () => {
  const id = (await cookies()).get(VISITOR_COOKIE)?.value;
  return id && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id) ? id : null;
};
export const recordVisit = async (visitor: string, path: string, source: string | null, origin: Origin) =>
  publicRpc("record_visit", {
    p_visitor: visitor, p_path: path, p_source: source, p_district: (await cookies()).get(DISTRICT_COOKIE)?.value ?? null, ...originArgs(origin),
  });

/** Notes roughly where a price was sent from, for the admin. The price is already in, so a failure here only goes to the log. */
const recordOrigin = (report: number) => noteOrigin((args) => userRpc("record_origin", { p_report: report, ...args }));

async function noteOrigin(save: (args: Args) => Promise<unknown>) {
  try {
    const h = await headers();
    const address = h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip");
    await save({ p_visitor: await visitorId(), p_address: address, ...originArgs(readOrigin(h)) });
  } catch (e) {
    console.error("The origin of a price was not saved:", (e as Error).message);
  }
}

export const myReports = async () => withUnit(((await userRpc("my_reports", { p_limit: MOST })) ?? []) as MyReport[]);
export const deleteMyReport = (id: number) => userRpc("delete_my_report", { p_id: id });
export const flagReport = async (id: number) => {
  if (await userRpc("flag_report", { p_id: id }, true) === null) throw new Error("NOT_SIGNED_IN");
};
export const sendMessage = async (m: Message) => {
  if (await userRpc("send_message", { p_message: m.message, p_name: m.name, p_contact: m.contact }, true) === null) throw new Error("NOT_SIGNED_IN");
};
export const requestProduct = async (name: string) => {
  if (await userRpc("request_product", { p_name: name }, true) === null) throw new Error("NOT_SIGNED_IN");
};

/** Undefined when this account has not joined yet. */
export const volunteerMe = async () => ((await volunteerRpc("volunteer_me")) as { data: Volunteer }[])[0]?.data;
export const volunteerPasswordDone = () => volunteerRpc("volunteer_password_done");
export const volunteerJoin = (v: NewVolunteer) => volunteerRpc("volunteer_join", { p_name: v.name, p_contact: v.contact, p_district: v.district });
export const volunteerAddMarket = (district: string, name: string) => volunteerRpc("volunteer_add_market", { p_district: district, p_name: name });
export const volunteerDropMarket = (market: number) => volunteerRpc("volunteer_drop_market", { p_market: market });
/** These two need 20261226000009_volunteer_work.sql. */
export const volunteerBoard = async () => ((await volunteerRpc("volunteer_board")) as { data: VolunteerBoard }[])[0].data;
export const volunteerShowName = (show: boolean) => volunteerRpc("volunteer_show_name", { p_show: show });
export const volunteerSheet = async (market: number, day: string) =>
  ((await volunteerRpc("volunteer_sheet", { p_market: market, p_day: day })) as { data: Sheet }[])[0].data;
/** The reason for each refused product. */
export const volunteerSave = async (market: number, day: string, rows: SheetRow[]) => {
  // The local database takes text here, Supabase the list itself.
  const saved = (await volunteerRpc("volunteer_save", { p_market: market, p_day: day, p_rows: isDemo ? JSON.stringify(rows) : rows })) as
    { product_id: string; error: string | null; report_id: number | null }[];
  const ids = saved.flatMap((r) => r.report_id ?? []);
  if (ids.length) await noteOrigin((args) => volunteerRpc("record_origins", { p_reports: ids, ...args }));
  return Object.fromEntries(saved.flatMap((r) => (r.error ? [[r.product_id, r.error]] : []))) as Record<string, string>;
};

export const adminReports = async (kind: string) => (await adminRpc("admin_reports", { p_kind: kind })) as AdminReport[];
export const adminOverview = async (): Promise<AdminOverview> => {
  const overview = ((await adminRpc("admin_overview")) as { data: AdminOverview }[])[0].data;
  // Not there until 20261226000002_volunteers.sql and 20261226000006_gov_review.sql have run.
  const [volunteers, gov] = await Promise.all([adminRpc("admin_volunteers_waiting"), adminRpc("admin_gov_waiting", { p_goods: GOV_GOOD_IDS })]
    .map((asked) => asked.catch(() => []) as Promise<{ waiting: number }[]>));
  return { ...overview, volunteers: volunteers[0]?.waiting ?? 0, gov: gov[0]?.waiting ?? 0 };
};
export const adminGovReview = async (state: string, days: number) =>
  ((await adminRpc("admin_gov_review", { p_goods: GOV_GOOD_IDS, p_state: state, p_days: days })) as { data: GovReview }[])[0].data;
/** Each row is [place, day, good, unit]. `wrong` null takes the decision back. */
/** The prices as they should have been written. The site then shows them as corrected. */
export const adminGovCorrect = (rows: GovFix[]) => adminRpc("admin_gov_correct", { p_rows: isDemo ? JSON.stringify(rows) : rows });
export const adminGovDecide = (rows: GovKey[], wrong: boolean | null) =>
  // The local database takes text here, Supabase the list itself.
  adminRpc("admin_gov_decide", { p_rows: isDemo ? JSON.stringify(rows) : rows, p_wrong: wrong });
/** What proxy.ts goes by too: SITE_CLOSED counts until the admin has chosen for the first time. */
export const siteIsOpen = async () => (await publicRpc<{ is_open: boolean }>("site_open"))[0]?.is_open ?? !SITE_CLOSED;
export const adminSetSite = (open: boolean) => adminRpc("admin_set_site", { p_open: open });
export const adminSetRanges = (days: number[]) => adminRpc("admin_set_ranges", { p_days: days });
export const adminStorage = async () => ((await adminRpc("admin_storage")) as { data: Storage }[])[0].data;
/** The next 1000 rows of one year's prices, and the key to go on from. */
export const adminBackup = async (what: string, year: number, after: string | null) => {
  const rows = (await adminRpc("admin_backup", { p_what: what, p_year: year, p_after: after })) as { key: string; data: Record<string, unknown> }[];
  return { rows: rows.map((r) => r.data), next: rows.length < 1000 ? null : rows[rows.length - 1].key };
};
export async function adminVolunteers(): Promise<AdminVolunteer[]> {
  // The work of the months is not there until 20261226000009_volunteer_work.sql has run.
  const [rows, work] = await Promise.all([
    adminRpc("admin_volunteers") as Promise<Omit<AdminVolunteer, "work">[]>,
    (adminRpc("admin_volunteer_work") as Promise<(VolunteerMonth & { user_id: string })[]>).catch(() => []),
  ]);
  return rows.map((v) => ({ ...v, work: work.filter((w) => w.user_id === v.user_id) }));
}
/** The new password is only in this answer: the database keeps no readable copy. */
export const adminResetVolunteer = async (user: string) => ((await adminRpc("admin_reset_volunteer", { p_user: user })) as { email: string; password: string }[])[0];
/** Undefined while it is off. */
export const adminNotice = async () => ((await adminRpc("admin_notice_state")) as Notice[])[0];
export const adminSetNotice = async (link: string | null) => ((await adminRpc("admin_set_notice", { p_link: link })) as Notice[])[0];
export const adminTryNotice = async () => ((await adminRpc("admin_try_notice")) as { error: string | null }[])[0].error;
export const adminSetVolunteer = (user: string, status: Exclude<VolunteerStatus, "waiting">) =>
  adminRpc("admin_set_volunteer", { p_user: user, p_status: status });
export const adminTraffic = async (days: number) => ((await adminRpc("admin_traffic", { p_days: days })) as { data: Traffic }[])[0].data;
export const adminOrigins = async (kind: string) => ((await adminRpc("admin_origins", { p_kind: kind })) as AdminOrigin[])
  // The local database gives a Date here, Supabase text.
  .map((r) => ({ ...r, sent_at: new Date(r.sent_at).toISOString() }));
export const adminRemoveSender = (id: number) => adminRpc("admin_remove_sender", { p_id: id });
export const adminReview = (id: number, hide: boolean) => adminRpc("admin_review", { p_id: id, p_hide: hide });
export const adminMessages = async () => (await adminRpc("admin_messages")) as AdminMessage[];
export const adminCloseMessage = (id: number) => adminRpc("admin_close_message", { p_id: id });
export const adminRequests = async () => (await adminRpc("admin_requests")) as AdminRequest[];
export const adminCloseRequest = (key: string) => adminRpc("admin_close_request", { p_key: key });
export const adminProducts = async () => (await adminRpc("admin_products")) as AdminProduct[];
export const adminAddProduct = (p: NewProduct) => adminRpc("admin_add_product", {
  p_id: p.id, p_name_bn: p.nameBn, p_name_en: p.nameEn, p_category: p.category, p_unit: p.unit, p_typical: p.typical,
  p_picture: p.picture, p_other_unit: p.otherUnit, p_other_typical: p.otherTypical,
});
export const adminSetTypical = (id: string, unit: string, typical: number) =>
  adminRpc("admin_set_typical", { p_id: id, p_unit: unit, p_typical: typical });
export const adminSetActive = (id: string, active: boolean) => adminRpc("admin_set_active", { p_id: id, p_active: active });
export const adminSaveOfficial = (o: OfficialPrice) => adminRpc("admin_save_official", {
  p_product: o.product_id, p_unit: o.unit_bn, p_day: o.on_date, p_low: o.low, p_high: o.high,
});
export const adminDeleteOfficial = (o: OfficialPrice) =>
  adminRpc("admin_delete_official", { p_product: o.product_id, p_unit: o.unit_bn, p_day: o.on_date });

/** The district from the URL, else the one picked last time, else the whole country. */
export async function currentDistrict(param: string | string[] | undefined): Promise<District | null> {
  const wanted = typeof param === "string" ? param : (await cookies()).get(DISTRICT_COOKIE)?.value;
  return (await listDistricts()).find((d) => d.id === wanted) ?? null;
}
