// Badges for giving prices. They count days and weeks more than prices, so there is nothing to win by making prices up.
// No money and no ranking, and only the person themselves sees them.
export type MyWork = { prices: number; days: number; weeks: number; products: number; firsts: number };

export type Badge = { id: string; name: string; what: string; of: keyof MyWork; need: number };
export const BADGES: Badge[] = [
  { id: "first", name: "প্রথম দাম", what: "একটা দাম দিয়েছেন", of: "prices", need: 1 },
  { id: "pioneer", name: "পথ দেখালেন", what: "জেলায় কোনো পণ্যের প্রথম দাম", of: "firsts", need: 1 },
  { id: "ten", name: "দশে দশ", what: "১০টা দাম", of: "prices", need: 10 },
  { id: "kinds", name: "ভরা ব্যাগ", what: "১০ রকম পণ্যের দাম", of: "products", need: 10 },
  { id: "days", name: "চেনা মুখ", what: "১০ দিন দাম দিয়েছেন", of: "days", need: 10 },
  { id: "month", name: "টানা চার", what: "পরপর ৪ সপ্তাহ", of: "weeks", need: 4 },
  { id: "fifty", name: "পঞ্চাশ পার", what: "৫০টা দাম", of: "prices", need: 50 },
  { id: "season", name: "বাজারের বন্ধু", what: "পরপর ১২ সপ্তাহ", of: "weeks", need: 12 },
];
export const hasBadge = (b: Badge, w: MyWork) => w[b.of] >= b.need;
export const badgesOf = (w: MyWork) => BADGES.filter((b) => hasBadge(b, w));
