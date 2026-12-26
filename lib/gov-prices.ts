// The Department of Agricultural Marketing's retail prices: which of its goods are which of our products.
// Prices are shown as published, under the department's own names and units. Nothing is converted or averaged.
import type { GovDay, GovKind, GovPrice, GovSummary, GovTrend } from "./types";

/** The department's number for each district, by our id. */
export const GOV_DISTRICTS: Record<string, number> = {
  dhaka: 47, gazipur: 41, narayanganj: 43, narsingdi: 40, manikganj: 46, munshiganj: 48, tangail: 44, kishoreganj: 45,
  faridpur: 52, gopalganj: 51, madaripur: 50, rajbari: 49, shariatpur: 42, chattogram: 8, "coxs-bazar": 9, cumilla: 1,
  brahmanbaria: 3, chandpur: 6, feni: 2, noakhali: 5, lakshmipur: 7, rangamati: 4, khagrachhari: 10, bandarban: 11,
  rajshahi: 15, chapainawabganj: 18, naogaon: 19, natore: 16, pabna: 13, sirajganj: 12, bogura: 14, joypurhat: 17,
  khulna: 27, bagerhat: 28, satkhira: 21, jashore: 20, jhenaidah: 29, magura: 26, narail: 23, kushtia: 25,
  chuadanga: 24, meherpur: 22, barishal: 33, bhola: 34, patuakhali: 31, pirojpur: 32, jhalokathi: 30, barguna: 35,
  sylhet: 36, moulvibazar: 37, habiganj: 38, sunamganj: 39, rangpur: 59, dinajpur: 54, thakurgaon: 58, panchagarh: 53,
  nilphamari: 56, lalmonirhat: 55, kurigram: 60, gaibandha: 57, mymensingh: 62, jamalpur: 63, sherpur: 61, netrokona: 64,
};

const UNITS: Record<number, string> = {
  2: "কেজি", 3: "লিটার", 4: "পিস", 5: "হালি", 8: "শত", 10: "১০ গ্রাম", 18: "কেজি", 20: "৫ লিটার",
};

/** For each product: the department's goods as [number, usual unit, name]. */
export const GOV_GOODS: Record<string, [number, number, string][]> = {
  alu: [[943, 2, "আলু (দেশীয়)"], [942, 2, "আলু (দেশীয়) - পুরানো"], [945, 2, "আলু (হল্যান্ড) - সাদা"], [944, 2, "আলু (হলান্ড)- সাদা (পুরানো)"], [947, 2, "আলু (হল্যান্ড) - লাল"], [946, 2, "আলু (হল্যান্ড) - লাল (পুরানো)"], [21014, 2, "আলু-আমদানীকৃৃত"]],
  begun: [[950, 2, "বেগুন- সাধারণ মানসম্পন্ন"], [949, 2, "বেগুন - উচ্চ মানসম্পন্ন"]],
  tomato: [[981, 2, "টমেটো"], [983, 2, "টমেটো (আমদানিকৃত)"]],
  "kacha-morich": [[837, 2, "কাঁচা মরিচ (দেশীয়)"], [21012, 2, "কাঁচা মরিচ (আমদানিকৃৃত)"]],
  shosha: [[976, 2, "শসা-দেশি"], [975, 2, "শসা-হাইব্রিড"]],
  potol: [[951, 2, "পটল"]],
  dherosh: [[963, 2, "ঢেঁড়স"]],
  korola: [[956, 2, "করল্লা"], [955, 18, "উচ্ছে"]],
  borboti: [[980, 2, "বরবটি"]],
  shim: [[979, 2, "শীম সাধারণমানের"], [978, 2, "শীম উন্নতমানের"]],
  gajor: [[972, 2, "গাজর"]],
  mula: [[988, 2, "মুলা (দেশীয়)"], [989, 2, "মূলা (চায়না)"]],
  "mishti-kumra": [[953, 2, "মিষ্টি কুমড়া"]],
  "kacha-pepe": [[958, 2, "কাঁচা পেঁপে"]],
  "kochur-mukhi": [[960, 2, "মুখিকচু"]],
  fulkopi: [[968, 2, "ফুলকপি"]],
  badhakopi: [[1011, 4, "বাঁধাকপি"], [969, 2, "বাঁধাকপি"]],
  lau: [[954, 4, "লাউ"]],
  "lal-shak": [[985, 2, "লাল শাক"]],
  "palong-shak": [[986, 2, "পালং শাক"]],
  "pui-shak": [[987, 2, "পুই শাঁক"]],
  lebu: [[926, 4, "এলাচি লেবু"], [927, 4, "কাগজী লেবু"]],
  jhinga: [[957, 2, "ঝিংগা"]],
  chichinga: [[965, 2, "চিচিংগা"]],
  dhundul: [[966, 2, "ধুন্দল"]],
  kakrol: [[962, 2, "কাকরল"]],
  "chal-kumra": [[952, 4, "চালকুমড়া"]],
  "kach-kola": [[973, 4, "সবুজ কলা"]],
  "kochur-loti": [[974, 2, "কচুরলতি"]],
  "mishti-alu": [[948, 2, "মিষ্টি আলু"]],
  olkopi: [[970, 2, "ওলকপি"]],
  shalgom: [[971, 2, "শালগম"]],
  motorshuti: [[964, 2, "মটরশুটি"]],
  rui: [[879, 2, "রুই-দেশী- ছোট (১.৫০-২.০০ কেজি)"], [878, 2, "রুই-দেশীয়- মাঝারি (২.৫০- ৪.৫০ কেজি)"], [877, 2, "রুই-দেশীয়- বড় (৫ কেজির উপরে)"], [881, 2, "রুই- আমদানীকৃত-ছোট (১.৫০-২.০০ কেজি)"], [880, 2, "রুই- আমদানীকৃত-মাঝারি(২.৫০-৪.৫০ কেজি)"], [882, 2, "রুই-আমদানীকৃত- বড় (৫ কেজির উপরে)"]],
  katla: [[885, 2, "কাতল- ছোট (১.৫০-২.০০ কেজি)"], [884, 2, "কাতল- মাঝারি (২.৫০-৪.৫০ কেজি)"], [883, 2, "কাতল- বড় (৫ কেজির উপরে)"], [886, 2, "কাতল(দেশীয়)"], [887, 2, "কাতল(আমদানীকৃত)"]],
  pangash: [[897, 2, "পাংগাস- ছোট"], [896, 2, "পাংগাস- বড়"]],
  tilapia: [[907, 2, "তেলাপিয়া/নাইলোটিকা"]],
  ilish: [[898, 2, "ইলিশ (৫০০-৯০০) গ্রাম"]],
  chingri: [[901, 2, "চিংড়ী- ছোট"], [899, 2, "চিংড়ী- বাগদা"]],
  golda: [[900, 2, "চিংড়ী- গলদা"]],
  koi: [[902, 2, "কৈ"]],
  shing: [[904, 2, "শিং"]],
  mrigel: [[889, 2, "মৃগেল- ছোট"], [888, 2, "মৃগেল- বড়"]],
  "silver-carp": [[905, 2, "সিলভার কার্প"]],
  "grass-carp": [[906, 2, "গ্রাসকার্প"]],
  magur: [[903, 2, "মাগুর"]],
  boal: [[893, 2, "বোয়াল- ছোট"], [892, 2, "বোয়াল- বড়"]],
  ayre: [[891, 2, "আইড়- ছোট"], [890, 2, "আইড়- বড়"]],
  rupchanda: [[908, 2, "রূপচাঁন্দা"]],
  koral: [[909, 2, "কোরাল"]],
  poa: [[910, 2, "পোয়া"]],
  shutki: [[686, 2, "শুকনা- লইট্যা"], [689, 2, "শুকনা- মাছ- কাচ্কী"], [687, 2, "শুকনা- পুঁটি"], [688, 2, "শুকনা মাছ- চিংড়ী"], [684, 2, "শুকনা- রূপ চাঁন্দা"], [685, 2, "শুকনা- সুরমা"]],
  broiler: [[2998, 2, "ব্রয়লার মুরগী"]],
  sonali: [[2999, 2, "সোনালি মুরগি"]],
  "deshi-murgi": [[675, 2, "দেশী মুরগি - ছোট (৫০০-৬৫০ গ্রাম)"], [674, 2, "দেশী মুরগি - মাঝারি (৭০০-৮৫০ গ্রাম)"], [673, 2, "দেশী মুরগি - বড় (৯০০ গ্রামের উপরে)"]],
  goru: [[677, 2, "মাংস- গরু"]],
  mohish: [[678, 2, "মাংস- মহিষ"]],
  khashi: [[875, 2, "মাংস (খাসী)"]],
  hash: [[733, 2, "দেশি হাঁস- ছোট(৫০০ - ৬০০ গ্রাম)"], [732, 2, "দেশি হাঁস- মাঝারি(৭০০ - ৮৫০ গ্রাম)"], [731, 2, "দেশি হাঁস- বড়(জ্যান্ত ৯০০ গ্রামের বেশি)"], [1008, 2, "হাঁস"]],
  dim: [[682, 5, "ডিম ফার্ম- লাল"], [683, 5, "ডিম ফার্ম- সাদা"]],
  "hasher-dim": [[992, 5, "ডিম হাঁস-(দেশীয়)"]],
  "deshi-dim": [[681, 5, "ডিম মুরগি-দেশীয়"]],
  dudh: [[664, 3, "গরুর দুধ (তরল)"]],
  "packet-dudh": [[665, 3, "মিল্কভিটা (তরল)"]],
  "gura-dudh": [[663, 2, "গুড়াদুধ (প্যাকেটজাতকৃত)"]],
  ghee: [[666, 2, "ঘি (দেশীয়)"]],
  peyaj: [[831, 2, "পেঁয়াজ- দেশীয়"], [833, 2, "পেঁয়াজ"]],
  "peyaj-amdani": [[832, 2, "পেঁয়াজ- আমদানীকৃত"]],
  roshun: [[834, 2, "রসুন (দেশীয়) -বড়"], [836, 2, "রসুন (আমদানীকৃত)"], [835, 2, "রসুুন - এক কোয়া"]],
  ada: [[839, 2, "আদা (দেশীয়)"], [838, 2, "আদা (দেশীয়) -পুরাতন"], [840, 2, "আদা (আমদানীকৃত)"]],
  "shukna-morich": [[749, 2, "শুকনো মরিচ (দেশি) - সাধারণ"], [643, 2, "শুকনা মরিচ (দেশীয়) - উচ্চমান সম্পন্ন"], [748, 2, "শুকনো মরিচ (আমদানি করা) - সাধারণ"], [744, 2, "শুকনা মরিচ (বগুড়া/রংপুর)- সাধারণ"], [639, 2, "শুকনা মরিচ (বগুড়া/রংপুর) - উচ্চমান সম্পন্ন"], [745, 2, "শুকনো লঙ্কা (বরিশাল/রায়পুর/চাঁদপুর)- সাধারণ"], [640, 2, "শুকনা মরিচ (বরিশাল/রায়পুর/চাঁদপুর) - উচ্চমান সম্পন্ন"], [746, 2, "শুকনো মরিচ (চট্টগ্রাম)- সাধারণ"], [641, 2, "শুকনা মরিচ (চট্টগ্রাম) - উচ্চমান সম্পন্ন"], [747, 2, "শুকনো মরিচ (বাট্টাকান্দি)- সাধারণ"], [642, 2, "শুকনা মরিচ (বাট্টাকান্দি) - উচ্চমান সম্পন্ন"]],
  jira: [[636, 10, "জিরা (বীজ)"]],
  elach: [[842, 10, "এলাচ - ছোট"], [841, 10, "এলাচ - বড়"]],
  daruchini: [[633, 10, "দারুচিনি (দারুচিনি)"]],
  lobongo: [[632, 10, "লবঙ্গ (লবঙ্গ)"]],
  golmorich: [[631, 10, "কালো মরিচ (গোলমোরিচ)"]],
  "mota-chal": [[604, 2, "চাল -আমন - মোটা"], [616, 2, "চাল -বোরো - হাইব্রিড - মোটা"], [1015, 2, "চাল-বোরো -মোটা"], [613, 2, "চাল -আমন - হাইব্রিড - মোটা"], [1004, 2, "চাল-আউশ-মোটা"], [619, 2, "চাল -আউশ - হাইব্রিড - মোটা"]],
  "polao-chal": [[740, 2, "চিনিগুড়া চাল"]],
  atta: [[627, 2, "আটা (লুজ) - সাদা"], [628, 2, "আটা (প্যাকেটজাত)"], [630, 2, "আটা (লুজ) - লাল"]],
  moyda: [[736, 2, "ময়দা (লুজ)"], [738, 2, "ময়দা (প্যাকেটজাত)"]],
  shuji: [[737, 2, "ময়দা-(সুজি)"]],
  "moshur-dal": [[798, 2, "মশুর (আমদানীকৃত) সাধারণ মান"], [797, 2, "মশুর (আমদানীকৃত) উন্নতমানের"], [2994, 2, "মসুর ডাল -দেশি-আস্ত"], [21013, 2, "মসুর ডাল -দেশি-ভাঙ্গা"]],
  "mug-dal": [[799, 2, "মুগ ডাল (দেশি)"], [800, 2, "মুগ ডাল (আমদানিকৃত)"], [788, 2, "ছোট মুগ ডাল (দেশি) - উন্নত মানের"], [789, 2, "ছোট মুগ ডাল (দেশি - সাধারণ)"]],
  chola: [[801, 2, "ছোলা (আস্ত)"], [21017, 18, "ছোলা (আমদানীকৃত)"], [21016, 18, "ছোলা (সাধারণমানের)"], [21015, 18, "ছোলা দেশী-উন্নতমানের"]],
  "boot-dal": [[802, 2, "ছোলা (ভাঙা)"]],
  mashkolai: [[794, 2, "মাশ কালাই (ভাঙা)"], [793, 2, "মাশ কালাই (আস্ত)"], [796, 2, "মাশ কালাই (ভাঙা) দেশি"], [795, 2, "মাশ কালাই (আস্ত) দেশি"]],
  khesari: [[805, 2, "খেসারি"]],
  "soyabin-tel": [[818, 3, "তৈল- সয়াবিন(খোলা)"], [21008, 3, "সয়াবিন তৈল (১ লিটার বোতল)"], [21009, 20, "সয়াবিন তৈল (৫ লিটার বোতল)"]],
  "shorishar-tel": [[816, 3, "তৈল- সরিষা-দেশীয় -সাধারণ"], [815, 3, "তৈল- সরিষা-আমদানীকৃত - উন্নতমানের"], [817, 3, "তৈল- সরিষা -আমদানীকৃত"]],
  "palm-tel": [[822, 3, "তৈল- পাম"]],
  chini: [[759, 2, "চিনি- আমদানীকৃত"], [760, 2, "চিনি- দেশী"]],
  lobon: [[764, 2, "আয়োডিনযুক্ত লবণ (প্যাকেটজাত)"], [765, 2, "আয়োডিনযুক্ত লবণ (খোলা) - সাধারণ"]],
  chira: [[991, 2, "চিড়া"]],
  muri: [[990, 2, "মুড়ি"]],
  gur: [[767, 2, "আখের গুড় (লাল চিনি)"], [768, 2, "খেজুরের গুড় (লাল চিনি)"]],
  kola: [[934, 5, "কলা-সাগর - সাধারণ"], [933, 5, "কলা- সাগর উন্নতমানের"]],
  "champa-kola": [[930, 5, "কলা-চাঁপা"]],
  peyara: [[21004, 2, "পেয়ারা (থাই)"], [707, 2, "পেয়ারা (কাজী)"], [693, 18, "পেঁয়ারা"]],
  apel: [[696, 2, "আপেল"], [705, 2, "আপেল (ভারত)"], [706, 2, "আপেল (পাকিস্তান)"]],
  malta: [[21001, 2, "মাল্টা"]],
  komola: [[695, 5, "কমলা"]],
  am: [[918, 2, "আম- হিমসাগর"], [919, 2, "আম- ল্যাংড়া"], [922, 2, "আম- আম্রপালি"], [917, 2, "আম- গোপালভোগ"], [920, 2, "আম- ফজলী"], [921, 2, "আম- আশ্বিনী"], [916, 2, "আম- গুটি"]],
  kathal: [[924, 4, "কাঠাল-ছোট"], [923, 4, "কাঁঠাল- বড় (৪ কেজির উপরে)"]],
  lichu: [[702, 8, "লিচু"], [709, 8, "লিচু (আমদানিকৃত )"]],
  jam: [[698, 2, "কালোজাম"]],
  anarosh: [[937, 4, "আনারস- দেশীয়"], [935, 4, "আনারস- ক্যালেংগা"], [936, 4, "আনারস- জলডবু"]],
  tormuj: [[700, 4, "তরমুজ"]],
  bangi: [[701, 4, "বাংগী"]],
  "paka-pepe": [[929, 2, "পাঁকা পেঁপে(ছোট)"], [928, 2, "পাঁকা পেঁপে(বড়)"]],
  dab: [[692, 4, "ডাব"]],
  narikel: [[703, 4, "নারকেল"]],
  angur: [[21000, 2, "আঙ্গুর"]],
  nashpati: [[697, 2, "নাশপাতি"]],
  khejur: [[939, 2, "খেজুর"]],
  dragon: [[21005, 2, "ড্রাগন"]],
  boroi: [[699, 2, "বরই"], [708, 2, "বরোই-কুল (আমদানিকৃত )"]],
  jambura: [[925, 4, "জাম্বুরা"]],
  amra: [[694, 2, "আমড়া"]],
  amloki: [[21007, 2, "আমলকি"]],
  jolpai: [[21006, 2, "জলপাই"]],
  tetul: [[940, 2, "তেঁতুল- বীচিসহ"], [941, 2, "তেঁতুল- বীচিছাড়া"]],
};

const GOODS = new Map(Object.entries(GOV_GOODS).flatMap(([product_id, goods]) =>
  goods.map(([id, unit, name], order) => [id, { product_id, unit, name, order }] as const)));

export const GOV_GOOD_IDS = [...GOODS.keys()];
/** What the department calls a good, which product it is and the name of its unit. */
export const govGood = (good: number, unit: number) => ({ ...GOODS.get(good)!, unit_bn: UNITS[unit] ?? "" });

/** A row of the district report (r_...) or of the national average (a_r_...). The spelling "howest" is theirs. */
type Row = {
  commodity_id: number; unit_retail?: number;
  r_lowestPrice?: string | null; r_highestPrice?: string | null;
  a_r_lowestPrice?: string | null; a_r_howestPrice?: string | null;
  kept?: boolean; fixed?: boolean;
};

/**
 * Leaves out prices that must be typing mistakes, unless the admin has checked one and kept it: the lowest above the highest, or an extra digit (1,400 to 22,000).
 * Dates (খেজুর) really do range that widely.
 */
export const believable = (product: string, low: number, high: number) =>
  low > 0 && high >= low && high <= low * (product === "khejur" ? 10 : 5);

export function readGovRows(rows: Row[], on_date: string): GovPrice[] {
  return rows.flatMap((r) => {
    const good = GOODS.get(r.commodity_id);
    const unit = UNITS[r.unit_retail ?? good?.unit ?? 0];
    const low = Number(r.r_lowestPrice ?? r.a_r_lowestPrice), high = Number(r.r_highestPrice ?? r.a_r_howestPrice);
    if (!good || !unit || !(r.kept || believable(good.product_id, low, high))) return [];
    return [{ good: r.commodity_id, product_id: good.product_id, name: good.name, unit_bn: unit, low, high, on_date, ...(r.fixed && { fixed: true as const }) }];
  });
}

export const readGovDay = ({ on_date, goods }: GovDay) =>
  readGovRows(goods.map(([commodity_id, unit_retail, low, high, kept]) =>
    ({ commodity_id, unit_retail, r_lowestPrice: String(low), r_highestPrice: String(high), kept: !!kept, fixed: kept === 2 })), on_date);

/** Days newest first. Each good keeps its newest price, in the order of GOV_GOODS. */
export function newestOfEach(days: GovPrice[][]): GovPrice[] {
  const newest = new Map<number, GovPrice>();
  for (const p of days.flat()) if (!newest.has(p.good)) newest.set(p.good, p);
  return [...newest.values()].sort((a, b) => GOODS.get(a.good)!.order - GOODS.get(b.good)!.order);
}

const middleOf = (p: { low: number; high: number }) => (p.low + p.high) / 2;

/** The kinds of a product by district. The kind that most districts have comes first, because districts sell different ones. */
export function comparable(days: (GovDay & { place: string })[]): GovKind[] {
  const all = days.flatMap((d) => readGovDay(d).map((p) => ({ ...p, place: d.place })));
  // A district that uses another unit than most cannot be compared with them.
  return [...Map.groupBy(all, (p) => p.good).values()].map((same) => {
    const rows = [...Map.groupBy(same, (p) => p.unit_bn).values()].sort((a, b) => b.length - a.length)[0].sort((a, b) => middleOf(a) - middleOf(b));
    return { good: rows[0].good, name: rows[0].name, unit_bn: rows[0].unit_bn, rows };
  }).sort((a, b) => b.rows.length - a.rows.length || GOODS.get(a.good)!.order - GOODS.get(b.good)!.order);
}

/** One line per product for the list: from the cheapest kind to the dearest, in the usual unit where there is one. */
export function summarise(prices: GovPrice[], usual: Map<string, string>, before: GovPrice[] = []): GovSummary[] {
  const old = new Map(before.map((p) => [p.good, p]));
  const byProduct = Map.groupBy(prices, (p) => p.product_id);
  return [...byProduct].map(([product_id, all]) => {
    const unit_bn = all.find((p) => p.unit_bn === usual.get(product_id))?.unit_bn ?? all[0].unit_bn;
    const same = all.filter((p) => p.unit_bn === unit_bn);
    return {
      product_id, unit_bn, low: Math.min(...same.map((p) => p.low)), high: Math.max(...same.map((p) => p.high)),
      on_date: same.map((p) => p.on_date).sort()[0], trend: trendOf(same, old), ...(same.some((p) => p.fixed) && { fixed: true as const }),
    };
  });
}

// Like with like: a kind that has no earlier price would otherwise look like a rise or a fall.
function trendOf(prices: GovPrice[], old: Map<number, GovPrice>): GovTrend | null {
  const pairs = prices.flatMap((p) => {
    const was = old.get(p.good);
    return was && was.unit_bn === p.unit_bn && was.on_date < p.on_date ? [{ p, was }] : [];
  });
  if (!pairs.length) return null;
  const middle = (all: GovPrice[]) => all.reduce((sum, p) => sum + (p.low + p.high) / 2, 0) / all.length;
  return { now: middle(pairs.map((x) => x.p)), before: middle(pairs.map((x) => x.was)), since: pairs.map((x) => x.was.on_date).sort()[0] };
}
