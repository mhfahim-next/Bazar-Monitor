const BN = "০১২৩৪৫৬৭৮৯";
const MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];

export const bnDigits = (s: string | number) => String(s).replace(/\d/g, (d) => BN[+d]);

export const num = (n: number, decimals = 0) =>
  bnDigits(n.toLocaleString("en-IN", { maximumFractionDigits: decimals }));

/** Prices under 20 taka keep one decimal: half a taka matters there. */
export const taka = (n: number) => `৳${num(n, n < 20 ? 1 : 0)}`;

export const takaRange = (low: number, high: number) =>
  low === high ? taka(low) : `${taka(low)}–${num(high, high < 20 ? 1 : 0)}`;

/** Said beside an official price that the admin corrected. */
export const FIXED = "সংশোধিত";

/** "2026-12-24" to "২৪ ডিসেম্বর" */
export const dayLabel = (iso: string) => {
  const [, m, d] = iso.split("-").map(Number);
  return `${bnDigits(d)} ${MONTHS[m - 1]}`;
};

/** "2026-12-24" to "২৪ ডিসেম্বর ২০২৬" */
export const dateLabel = (iso: string) => `${dayLabel(iso)} ${bnDigits(iso.slice(0, 4))}`;

/** "2026-12-24" to "ডিসেম্বর ২০২৬" */
export const monthLabel = (iso: string) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${bnDigits(iso.slice(0, 4))}`;

/** A day of another year is written with its year. */
export const relativeDay = (iso: string, today: string) =>
  iso === today ? "আজ" : iso === addDays(today, -1) ? "গতকাল" : iso.slice(0, 4) === today.slice(0, 4) ? dayLabel(iso) : dateLabel(iso);

export const addDays = (iso: string, n: number) =>
  new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

export const dayNumber = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / 86400000;

export const dhakaToday = () => new Date(Date.now() + 6 * 3600000).toISOString().slice(0, 10);

/** Accepts ৩০, 30, 30.5 and 1,200. Returns NaN for anything else. */
export const parseNumber = (s: string) => {
  const t = s.trim().replace(/[০-৯]/g, (d) => String(BN.indexOf(d))).replace(/,/g, "");
  return /^\d+(\.\d+)?$|^\.\d+$/.test(t) ? Number(t) : NaN;
};

/** For searching. NFC because letters such as য় can be typed two ways. Also forgives spaces and the spellings people most often mix up (পেয়াজ/পেঁয়াজ, পুই শাক/পুঁইশাক). */
export const searchKey = (s: string) =>
  s.normalize("NFC").toLowerCase().replace(/[\s\u200c\u200d\u0981()-]/g, "")
    .replace(/ী/g, "ি").replace(/ূ/g, "ু").replace(/ণ/g, "ন").replace(/[শষ]/g, "স");

/** Percent change, or null when it is too small to mention. */
export const change = (now: number | null, before: number | null) => {
  if (!now || !before) return null;
  const pct = Math.round(((now - before) / before) * 100);
  return pct === 0 ? null : pct;
};
