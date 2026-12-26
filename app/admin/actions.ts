"use server";

import { updateTag } from "next/cache";
import { TAGS } from "@/lib/cache";
import { govPrices } from "@/lib/gov";
import { summarise } from "@/lib/gov-prices";
import { SITE_URL } from "@/lib/hosts";
import {
  adminAddProduct, adminBackup, adminCloseMessage, adminCloseRequest, adminDeleteOfficial, adminGovCorrect, adminGovDecide, adminGovReview, adminMessages, adminNotice, adminOrigins, adminOverview, adminProducts, adminRemoveSender, adminReports, adminRequests, adminResetVolunteer, adminReview,
  adminSaveOfficial, adminSetActive, adminSetNotice, adminSetRanges, adminSetSite, adminSetTypical, adminSetVolunteer, adminStorage, adminTraffic, adminTryNotice, adminVolunteers, historyRanges, listProducts, siteIsOpen,
} from "@/lib/db";
import type { AdminMessage, AdminOrigin, AdminOverview, AdminProduct, AdminReport, AdminRequest, AdminVolunteer, GovFix, GovKey, GovReview, GovSummary, NewProduct, Notice, OfficialPrice, Storage, Traffic } from "@/lib/types";

const MESSAGES: Record<string, string> = {
  BAD_PRODUCT: "বাংলা নাম, ইংরেজি নাম, ধরন, হিসাব আর ছবি ঠিকমতো দিন। ইংরেজি নামে শুধু ইংরেজি অক্ষর ও সংখ্যা চলবে।",
  PRODUCT_EXISTS: "এই নামে পণ্য আগে থেকেই আছে। লুকানো থাকলে “পণ্য” তালিকা থেকে ফিরিয়ে আনুন।",
  BAD_NUMBER: "দাম সংখ্যায় লিখুন। কম দাম বেশি দামের চেয়ে বড় হতে পারবে না।",
  UNKNOWN_UNIT: "এই পণ্য এই হিসাবে বিক্রি হয় না।",
  "Could not find the function public.admin_set_site": "এই সুইচটা এখনো চালু হয়নি। Supabase-এর SQL Editor-এ supabase/migrations/20261226000003_site_open.sql ফাইলটা একবার চালান।",
  ...Object.fromEntries(["admin_set_ranges", "admin_storage", "admin_backup"].map((fn) => [`Could not find the function public.${fn}`,
    "এই অংশটা এখনো চালু হয়নি। Supabase-এর SQL Editor-এ supabase/migrations/20261226000005_settings.sql ফাইলটা একবার চালান।"])),
  ...Object.fromEntries(["admin_gov_review", "admin_gov_decide"].map((fn) => [`Could not find the function public.${fn}`,
    "এই অংশটা এখনো চালু হয়নি। Supabase-এর SQL Editor-এ supabase/migrations/20261226000006_gov_review.sql ফাইলটা একবার চালান।"])),
  "Could not find the function public.admin_gov_correct":
    "দাম ঠিক করার অংশটা এখনো চালু হয়নি। Supabase-এর SQL Editor-এ supabase/migrations/20261226000011_gov_correct.sql ফাইলটা একবার চালান।",
  ...Object.fromEntries(["admin_reset_volunteer", "admin_notice_state", "admin_set_notice", "admin_try_notice"].map((fn) => [`Could not find the function public.${fn}`,
    "এই অংশটা এখনো চালু হয়নি। Supabase-এর SQL Editor-এ supabase/migrations/20261226000007_volunteers_and_map.sql ফাইলটা একবার চালান।"])),
  "Could not find the function public.admin_volunteers": "এই অংশটা এখনো চালু হয়নি। Supabase-এর SQL Editor-এ supabase/migrations/20261226000002_volunteers.sql ফাইলটা একবার চালান।",
  "Could not find the function": "এই অংশটা এখনো চালু হয়নি। Supabase-এর SQL Editor-এ supabase/migrations/20261226000001_analytics.sql ফাইলটা একবার চালান।",
  BAD_DATE: "গত এক বছরের মধ্যের তারিখ দিন।",
};

export type AdminResult<T> = { data: T; error?: undefined; signedOut?: undefined } | { data?: undefined; error: string; signedOut?: boolean };

// Every function below ends in a database call that refuses anyone who is not an admin. Only siteAction and rangesAction do not: what they answer is public.
async function attempt<T>(work: () => Promise<T>): Promise<AdminResult<T>> {
  try {
    return { data: await work() };
  } catch (e) {
    const message = (e as Error).message;
    if (message.includes("NOT_ADMIN")) return { error: "আগে অ্যাডমিন হিসেবে ঢুকুন।", signedOut: true };
    const code = Object.keys(MESSAGES).find((k) => message.includes(k));
    if (!code) console.error("admin action failed", e);
    return { error: code ? MESSAGES[code] : "কাজটা হয়নি। একটু পরে আবার চেষ্টা করুন।" };
  }
}
/** `changed`: which of the kept answers are out of date after this. */
const done = async (work: Promise<unknown>, ...changed: string[]) => { await work; changed.forEach((tag) => updateTag(tag)); return true; };

export async function overviewAction(): Promise<AdminResult<AdminOverview>> { return attempt(adminOverview); }
export async function siteAction(): Promise<AdminResult<boolean>> { return attempt(siteIsOpen); }
export async function setSiteAction(open: boolean) { return attempt(() => done(adminSetSite(open))); }
export async function rangesAction(): Promise<AdminResult<number[]>> { return attempt(historyRanges); }
export async function setRangesAction(days: number[]) { return attempt(() => done(adminSetRanges(days), TAGS.lists)); }
export async function storageAction(): Promise<AdminResult<Storage>> { return attempt(adminStorage); }
export type BackupKind = "gov" | "prices";
export async function backupAction(what: BackupKind, year: number, after: string | null) { return attempt(() => adminBackup(what, year, after)); }
export async function trafficAction(days: number): Promise<AdminResult<Traffic>> { return attempt(() => adminTraffic(days)); }
export async function originsAction(kind: string): Promise<AdminResult<AdminOrigin[]>> { return attempt(() => adminOrigins(kind)); }
export async function removeSenderAction(id: number) { return attempt(() => done(adminRemoveSender(id), TAGS.prices)); }
export async function reportsAction(kind: string): Promise<AdminResult<AdminReport[]>> { return attempt(() => adminReports(kind)); }
export async function reviewAction(id: number, hide: boolean) { return attempt(() => done(adminReview(id, hide), TAGS.prices)); }
export async function volunteersAction(): Promise<AdminResult<AdminVolunteer[]>> { return attempt(adminVolunteers); }
export async function setVolunteerAction(user: string, status: "active" | "stopped") { return attempt(() => done(adminSetVolunteer(user, status))); }
export async function resetVolunteerAction(user: string) { return attempt(() => adminResetVolunteer(user)); }
export async function noticeAction(): Promise<AdminResult<Notice | null>> { return attempt(async () => (await adminNotice()) ?? null); }
export async function setNoticeAction(on: boolean): Promise<AdminResult<Notice | null>> { return attempt(async () => (await adminSetNotice(on ? `${SITE_URL}/admin/volunteers` : null)) ?? null); }
/** What went wrong while sending, or null. */
export async function tryNoticeAction(): Promise<AdminResult<string | null>> { return attempt(adminTryNotice); }
export async function requestsAction(): Promise<AdminResult<AdminRequest[]>> { return attempt(adminRequests); }
export async function closeRequestAction(key: string) { return attempt(() => done(adminCloseRequest(key))); }
export async function messagesAction(): Promise<AdminResult<AdminMessage[]>> { return attempt(adminMessages); }
export async function closeMessageAction(id: number) { return attempt(() => done(adminCloseMessage(id))); }
export async function productsAction(): Promise<AdminResult<AdminProduct[]>> { return attempt(adminProducts); }
export async function addProductAction(p: NewProduct) { return attempt(() => done(adminAddProduct(p), TAGS.lists)); }
export async function setTypicalAction(id: string, unit: string, typical: number) { return attempt(() => done(adminSetTypical(id, unit, typical))); }
export async function setActiveAction(id: string, active: boolean) { return attempt(() => done(adminSetActive(id, active), TAGS.lists, TAGS.prices)); }
export async function govReviewAction(state: string, days: number): Promise<AdminResult<GovReview>> { return attempt(() => adminGovReview(state, days)); }
export async function govDecideAction(rows: GovKey[], wrong: boolean | null) { return attempt(() => done(adminGovDecide(rows, wrong), TAGS.official)); }
export async function govCorrectAction(rows: GovFix[]) { return attempt(() => done(adminGovCorrect(rows), TAGS.official)); }
/** For the daily picture: every product's newest official price in a place with its change in a week, and which of them are waiting for review. */
export async function postAction(place: string | null): Promise<AdminResult<{ place: string; prices: GovSummary[]; doubted: string[] }>> {
  return attempt(async () => {
    // The review refuses anyone who is not an admin. It is empty until its SQL has run.
    const [review, products, gov] = await Promise.all([
      adminGovReview("waiting", 15).catch((e: Error) => { if (e.message.includes("NOT_ADMIN")) throw e; return null; }), listProducts(), govPrices(place),
    ]);
    const good = new Map(gov?.prices.map((p) => [p.good, p.product_id]));
    return {
      place: place ?? "", prices: summarise(gov?.prices ?? [], new Map(products.map((p) => [p.id, p.unit_bn])), gov?.before),
      doubted: [...new Set(review?.rows.flatMap((r) => (r.place === (place ?? "all") && good.get(r.good)) || []))],
    };
  });
}
export async function saveOfficialAction(o: OfficialPrice) { return attempt(() => done(adminSaveOfficial(o), TAGS.official)); }
export async function deleteOfficialAction(o: OfficialPrice) { return attempt(() => done(adminDeleteOfficial(o), TAGS.official)); }
