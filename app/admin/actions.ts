"use server";

import {
  adminAddProduct, adminCloseMessage, adminCloseRequest, adminDeleteOfficial, adminMessages, adminProducts, adminReports, adminRequests, adminReview,
  adminSaveOfficial, adminSetActive, adminSetTypical,
} from "@/lib/db";
import type { AdminMessage, AdminProduct, AdminReport, AdminRequest, NewProduct, OfficialPrice } from "@/lib/types";

const MESSAGES: Record<string, string> = {
  BAD_PRODUCT: "বাংলা নাম, ইংরেজি নাম, ধরন, হিসাব আর ছবি ঠিকমতো দিন। ইংরেজি নামে শুধু ইংরেজি অক্ষর ও সংখ্যা চলবে।",
  PRODUCT_EXISTS: "এই নামে পণ্য আগে থেকেই আছে। লুকানো থাকলে “পণ্য” তালিকা থেকে ফিরিয়ে আনুন।",
  BAD_NUMBER: "দাম সংখ্যায় লিখুন। কম দাম বেশি দামের চেয়ে বড় হতে পারবে না।",
  UNKNOWN_UNIT: "এই পণ্য এই হিসাবে বিক্রি হয় না।",
  BAD_DATE: "গত এক বছরের মধ্যের তারিখ দিন।",
};

export type AdminResult<T> = { data: T; error?: undefined; signedOut?: undefined } | { data?: undefined; error: string; signedOut?: boolean };

// Every function below ends in a database call that refuses anyone who is not an admin.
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
const done = async (work: Promise<unknown>) => { await work; return true; };

export async function reportsAction(kind: string): Promise<AdminResult<AdminReport[]>> { return attempt(() => adminReports(kind)); }
export async function reviewAction(id: number, hide: boolean) { return attempt(() => done(adminReview(id, hide))); }
export async function requestsAction(): Promise<AdminResult<AdminRequest[]>> { return attempt(adminRequests); }
export async function closeRequestAction(key: string) { return attempt(() => done(adminCloseRequest(key))); }
export async function messagesAction(): Promise<AdminResult<AdminMessage[]>> { return attempt(adminMessages); }
export async function closeMessageAction(id: number) { return attempt(() => done(adminCloseMessage(id))); }
export async function productsAction(): Promise<AdminResult<AdminProduct[]>> { return attempt(adminProducts); }
export async function addProductAction(p: NewProduct) { return attempt(() => done(adminAddProduct(p))); }
export async function setTypicalAction(id: string, unit: string, typical: number) { return attempt(() => done(adminSetTypical(id, unit, typical))); }
export async function setActiveAction(id: string, active: boolean) { return attempt(() => done(adminSetActive(id, active))); }
export async function saveOfficialAction(o: OfficialPrice) { return attempt(() => done(adminSaveOfficial(o))); }
export async function deleteOfficialAction(o: OfficialPrice) { return attempt(() => done(adminDeleteOfficial(o))); }
