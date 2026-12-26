"use server";

import { updateTag } from "next/cache";
import { TAGS } from "@/lib/cache";
import type { MyWork } from "@/lib/badges";
import { comparePrice, deleteMyReport, flagReport, listDistricts, listMarkets, myReports, myWork, requestProduct, sendMessage, submitPrice } from "@/lib/db";
import { type Deal, officialOf } from "@/lib/deal";
import { govPrices } from "@/lib/gov";
import type { Message, MyReport, PriceInput } from "@/lib/types";

const MESSAGES: Record<string, string> = {
  NOT_SIGNED_IN: "সংযোগ করা যায়নি। পেজটা রিফ্রেশ করে আবার চেষ্টা করুন।",
  UNKNOWN_PRODUCT: "পণ্যটা তালিকায় নেই। অন্য একটা বেছে নিন।",
  UNKNOWN_KIND: "এই ধরনটা তালিকায় নেই। অন্য একটা বেছে নিন।",
  UNKNOWN_UNIT: "এই পণ্য এই হিসাবে নেওয়া হয় না। অন্য হিসাব বেছে নিন।",
  UNKNOWN_DISTRICT: "জেলা বেছে নিন।",
  BAD_NUMBER: "পরিমাণ আর দাম সংখ্যায় লিখুন।",
  PRICE_OUT_OF_RANGE: "এই পণ্যের জন্য দামটা অস্বাভাবিক। কী হিসাবে কিনেছেন, পরিমাণ আর মোট দাম আরেকবার দেখুন।",
  BAD_DATE: "গত ৩০ দিনের মধ্যের তারিখ দিন।",
  BAD_MARKET: "বাজারের নামে ফোন নম্বর বা লিংক দেওয়া যাবে না।",
  DAILY_LIMIT: "আজকের মতো ৬০টা দাম দেওয়া হয়ে গেছে। কাল আবার দিন।",
  PRODUCT_LIMIT: "এই দিনের জন্য এই পণ্যের দাম আপনি ৩ বার দিয়েছেন।",
  OWN_REPORT: "এই দামটা আপনারই দেওয়া। “আমার দাম” পাতা থেকে মুছে দিন।",
  FLAG_LIMIT: "আজকের মতো ২০টা দাম জানানো হয়ে গেছে। কাল আবার জানান।",
  BAD_NAME: "শুধু পণ্যের নাম লিখুন, ২ থেকে ৬০ অক্ষরে। ফোন নম্বর বা লিংক দেওয়া যাবে না।",
  REQUEST_LIMIT: "আজকের মতো ৫টা পণ্যের নাম পাঠানো হয়ে গেছে। কাল আবার পাঠান।",
  BAD_MESSAGE: "বার্তাটা ১০ থেকে ২০০০ অক্ষরের মধ্যে লিখুন।",
  MESSAGE_LIMIT: "আজকের মতো ৫টা বার্তা পাঠানো হয়ে গেছে। কাল আবার পাঠান।",
};

type Result = { error?: string };

async function attempt(work: () => Promise<unknown>, otherwise: string): Promise<Result> {
  try {
    await work();
    return {};
  } catch (e) {
    const code = Object.keys(MESSAGES).find((k) => (e as Error).message.includes(k));
    if (!code) console.error(otherwise, e);
    return { error: code ? MESSAGES[code] : otherwise };
  }
}

/** The kept prices are out of date now, on the server and in this browser. */
const pricesChanged = () => updateTag(TAGS.prices);

/** Besides whether it went in: how the price compares, and what the badges are counted from now. */
export async function submitPriceAction(input: PriceInput): Promise<Result & { deal?: Deal; work?: MyWork }> {
  let id = 0;
  const res = await attempt(async () => { id = await submitPrice(input); pricesChanged(); }, "দাম জমা হয়নি। একটু পরে আবার চেষ্টা করুন।");
  if (res.error) return res;
  // The price is in. Whatever fails from here on is only left out.
  const [deal, work] = await Promise.all([dealOf(id, input).catch((e) => { console.error("A price could not be compared:", e); return undefined; }), myWork()]);
  return { deal, work };
}

async function dealOf(id: number, p: PriceInput): Promise<Deal> {
  const [found, here, country, districts] = await Promise.all([comparePrice(id), govPrices(p.district), govPrices(null), listDistricts()]);
  return {
    paid: p.total / p.quantity, quantity: p.quantity, unit: p.unit, district: districts.find((d) => d.id === p.district)?.name_bn ?? "",
    buyers: found?.buyers ?? null, official: officialOf(p, here?.prices ?? [], country?.prices ?? []), first: found?.first ?? false,
  };
}
export async function flagReportAction(id: number): Promise<Result> {
  return attempt(() => flagReport(id).then(pricesChanged), "জানানো যায়নি। একটু পরে আবার চেষ্টা করুন।");
}
export async function requestProductAction(name: string): Promise<Result> {
  return attempt(() => requestProduct(name), "নামটা পাঠানো যায়নি। একটু পরে আবার চেষ্টা করুন।");
}
export async function sendMessageAction(m: Message): Promise<Result> {
  return attempt(() => sendMessage(m), "বার্তা পাঠানো যায়নি। একটু পরে আবার চেষ্টা করুন।");
}

/** Market names others in this district have used, offered while typing. */
export async function marketsAction(district: string): Promise<string[]> {
  return listMarkets(district);
}

export async function myPricesAction(): Promise<{ rows: MyReport[]; work?: MyWork }> {
  const [rows, work] = await Promise.all([myReports(), myWork()]);
  return { rows, work };
}

export async function deleteReportAction(id: number) {
  await deleteMyReport(id);
  pricesChanged();
}
