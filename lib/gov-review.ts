// The admin's review of odd official prices: days in a row become one case, with a reason and a piece of advice in words.
// No network and no database, so tests can load it.
import { num, taka, takaRange } from "./format";
import { believable, govGood } from "./gov-prices";
import type { GovKey, GovSuspect } from "./types";

export type GovCase = {
  key: string; place: string; name: string; product_id: string; unit_bn: string;
  first: string; last: string; rows: GovSuspect[];
  /** The likeliest mistake of these days. The reason is about this one. */
  worst: GovSuspect; chance: number;
  /** False when the site's own check already leaves all of them out. */
  onSite: boolean;
};

/** A weekend and a holiday do not break a row of days. */
const GAP = 7;
const dayOf = (iso: string) => Date.parse(iso) / 86400000;
const swapped = (s: GovSuspect) => s.low > s.high;

export const keysOf = (cases: GovCase[]): GovKey[] => cases.flatMap((c) => c.rows.map((r): GovKey => [r.place, r.day, r.good, r.unit]));

/** Likeliest first, then newest. */
export function groupSuspects(rows: GovSuspect[]): GovCase[] {
  const runs: GovSuspect[][] = [];
  for (const same of Map.groupBy(rows, (r) => `${r.place} ${r.good} ${r.unit} ${swapped(r)}`).values()) {
    let run: GovSuspect[] = [];
    for (const r of same.toSorted((a, b) => a.day.localeCompare(b.day))) {
      if (!run.length || dayOf(r.day) - dayOf(run.at(-1)!.day) > GAP) runs.push(run = []);
      run.push(r);
    }
  }
  return runs.map((run) => {
    const { place, good, unit } = run[0];
    const { product_id, name, unit_bn } = govGood(good, unit);
    const worst = run.reduce((a, b) => (b.chance >= a.chance ? b : a));
    return {
      key: `${place} ${good} ${unit} ${run[0].day} ${swapped(run[0])}`, place, name, product_id, unit_bn,
      first: run[0].day, last: run.at(-1)!.day, rows: run, worst, chance: worst.chance,
      onSite: run.some((r) => believable(product_id, r.low, r.high)),
    };
  }).sort((a, b) => b.chance - a.chance || b.last.localeCompare(a.last));
}

export const LIKELY = 80, UNSURE = 50;
export const adviceOf = (chance: number) =>
  chance >= LIKELY ? "ভুল ধরে ঠিক করতে বা বাদ দিতে পারেন" : chance >= UNSURE ? "নিশ্চিত না, উৎসে মিলিয়ে দেখুন" : "রেখে দিতে পারেন, সংখ্যা দুটো শুধু উল্টো লেখা";

/** The different prices that were published in one case, commonest first. Each can be put right on its own. */
export function publishedIn(rows: GovSuspect[]) {
  const all = [...Map.groupBy(rows, (r) => `${r.low} ${r.high}`).values()];
  return all.map((same) => ({ key: `${same[0].low} ${same[0].high}`, low: same[0].low, high: same[0].high, rows: same, fixed: same[0].fixed ?? null }))
    .sort((a, b) => b.rows.length - a.rows.length);
}

/** What the right price may have been, to pick from: the slip of the pen undone, then what was usual. Never filled in by itself. */
export function fixesFor(s: GovSuspect): { label: string; low: number; high: number }[] {
  const usual = s.country ?? s.here, found: { label: string; low: number; high: number }[] = [];
  const add = (label: string, low: number, high: number) => {
    if (low > 0 && low <= high && !(low === s.low && high === s.high) && !found.some((f) => f.low === low && f.high === high)) found.push({ label, low, high });
  };
  const low = usual && undone(s.low, usual[0]), high = usual && undone(s.high, usual[1]);
  if (low && high) add("অঙ্কের ভুল ধরলে", low, high);
  if (swapped(s)) add("উল্টে দিলে", s.high, s.low);
  if (s.here) add("আগে-পরের দাম", ...s.here);
  if (s.country) add("জেলাগুলোর মাঝামাঝি", ...s.country);
  return found;
}

/** The number itself when it is close to the usual one, or what it was before a digit too many or too few. */
function undone(is: number, was: number) {
  const digits = String(is), half = digits.slice(0, digits.length / 2);
  const twice = digits.length % 2 === 0 && half + half === digits ? [Number(half)] : [];
  return [is, ...twice, is / 10, is / 100, is * 10].find((x) => about(x / was, 1));
}

const about = (x: number, times: number) => x >= times * 0.7 && x <= times * 1.4;

/** Why this price looks wrong, and what may have happened. */
export function reasonOf(s: GovSuspect): string {
  const usual = s.country ?? s.here;
  const slip = usual && ([[s.low, usual[0]], [s.high, usual[1]]] as const).map(([is, was]) => slipOf(is, was)).find(Boolean);
  if (swapped(s)) return s.chance < UNSURE ? "কম দামের ঘরে বেশি দাম লেখা, তবে দুটোই কাছাকাছি।" : `কম দাম (${taka(s.low)}) বেশি দামের (${taka(s.high)}) চেয়ে বড়, যা হতে পারে না।${slip ? ` ${slip}` : ""}`;
  if (slip) return `${compare(s, usual!)} ${slip}`;
  return usual ? compare(s, usual) : `কম আর বেশি দামের ফারাক ${num(s.high / s.low)} গুণ, যা একই জিনিসে সাধারণত হয় না।`;
}

function compare(s: GovSuspect, [low, high]: [number, number]) {
  const said = `সাধারণত ${takaRange(low, high)}, এখানে ${takaRange(s.low, s.high)}।`;
  const wide = s.high / s.low;
  return wide >= 5 ? `${said} কম আর বেশি দামের ফারাকই ${num(wide)} গুণ।` : said;
}

function slipOf(is: number, was: number) {
  const digits = String(is), half = digits.length / 2;
  if (digits.length >= 4 && digits.length % 2 === 0 && digits.slice(0, half) === digits.slice(half) && about(Number(digits.slice(0, half)) / was, 1))
    return `${num(Number(digits.slice(0, half)))} হয়তো দুবার লেখা হয়ে গেছে।`;
  if (about(is / was, 10)) return "হয়তো একটা অঙ্ক বা শূন্য বেশি পড়েছে।";
  if (about(is / was, 100)) return "হয়তো দুটো অঙ্ক বা শূন্য বেশি পড়েছে।";
  if (about(was / is, 10)) return "হয়তো একটা অঙ্ক বা শূন্য কম পড়েছে।";
  return "";
}
