"use server";

import { updateTag } from "next/cache";
import { TAGS } from "@/lib/cache";
import { volunteerAddMarket, volunteerBoard, volunteerDropMarket, volunteerJoin, volunteerMe, volunteerPasswordDone, volunteerSave, volunteerSheet, volunteerShowName } from "@/lib/db";
import type { NewVolunteer, Sheet, SheetRow, Volunteer, VolunteerBoard } from "@/lib/types";

const MESSAGES: Record<string, string> = {
  NOT_VOLUNTEER: "আপনার অ্যাকাউন্ট এখন চালু নেই। পেজটা রিফ্রেশ করুন।",
  BAD_PERSON: "নাম আর যোগাযোগের নম্বর বা লিংক ঠিকমতো লিখুন।",
  UNKNOWN_DISTRICT: "জেলা বেছে নিন।",
  UNKNOWN_MARKET: "বাজারটা আপনার তালিকায় নেই। পেজটা রিফ্রেশ করুন।",
  BAD_MARKET: "বাজারের নাম ২ থেকে ৬০ অক্ষরে লিখুন। ফোন নম্বর বা লিংক দেওয়া যাবে না।",
  MARKET_LIMIT: "একজন সর্বোচ্চ ১০টা বাজার নিতে পারেন।",
  UNKNOWN_UNIT: "এই পণ্য এই হিসাবে নেওয়া হয় না।",
  PRICE_OUT_OF_RANGE: "দামটা অস্বাভাবিক। পরিমাণ আর টাকা আরেকবার দেখুন।",
  BAD_NUMBER: "দাম সংখ্যায় লিখুন।",
  BAD_DATE: "গত ৭ দিনের মধ্যের তারিখ দিন।",
  DAILY_LIMIT: "আজকের মতো ৪০০টা দাম হয়ে গেছে। কাল আবার দিন।",
  "Could not find the function": "ভলান্টিয়ার প্যানেল এখনো চালু হয়নি। যিনি লিংক দিয়েছেন তাঁকে জানান।",
};
const say = (message: string) => MESSAGES[Object.keys(MESSAGES).find((k) => message.includes(k)) ?? ""];

export type Answer<T> = { data: T; error?: undefined; signedOut?: undefined } | { data?: undefined; error: string; signedOut?: boolean };

// Every function below ends in a database call that refuses anyone who is not a volunteer.
async function attempt<T>(work: () => Promise<T>): Promise<Answer<T>> {
  try {
    return { data: await work() };
  } catch (e) {
    const message = (e as Error).message;
    if (message.includes("NOT_SIGNED_IN")) return { error: "আগে লগইন করুন।", signedOut: true };
    const known = say(message);
    if (!known) console.error("volunteer action failed", e);
    return { error: known ?? "কাজটা হয়নি। একটু পরে আবার চেষ্টা করুন।" };
  }
}

const me = async () => (await volunteerMe()) ?? null;
/** Null for an account that has not joined yet. */
export async function meAction(): Promise<Answer<Volunteer | null>> { return attempt(me); }
export async function joinAction(v: NewVolunteer): Promise<Answer<Volunteer | null>> { return attempt(async () => { await volunteerJoin(v); return me(); }); }
export async function passwordDoneAction(): Promise<Answer<Volunteer | null>> { return attempt(async () => { await volunteerPasswordDone(); return me(); }); }
export async function addMarketAction(district: string, name: string): Promise<Answer<Volunteer | null>> {
  return attempt(async () => { await volunteerAddMarket(district, name); return me(); });
}
export async function dropMarketAction(market: number): Promise<Answer<Volunteer | null>> {
  return attempt(async () => { await volunteerDropMarket(market); return me(); });
}
export async function boardAction(): Promise<Answer<VolunteerBoard>> { return attempt(volunteerBoard); }
export async function showNameAction(show: boolean): Promise<Answer<VolunteerBoard>> {
  return attempt(async () => { await volunteerShowName(show); return volunteerBoard(); });
}
export async function sheetAction(market: number, day: string): Promise<Answer<Sheet>> { return attempt(() => volunteerSheet(market, day)); }

/** `refused`: what to say about each product that was not saved. */
export async function saveSheetAction(market: number, day: string, rows: SheetRow[]): Promise<Answer<{ refused: Record<string, string>; sheet: Sheet }>> {
  return attempt(async () => {
    const refused = await volunteerSave(market, day, rows);
    updateTag(TAGS.prices);
    return {
      refused: Object.fromEntries(Object.entries(refused).map(([product, code]) => [product, say(code) ?? "দামটা জমা হয়নি।"])),
      sheet: await volunteerSheet(market, day),
    };
  });
}
