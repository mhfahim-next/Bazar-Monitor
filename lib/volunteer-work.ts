// What a volunteer has to do in a month for a certificate. No network, so tests can load it.
import type { VolunteerMonth } from "./types";

export const NEED = { days: 5, prices: 30 };

/** Only for a month that is over, so that the numbers on it are final. */
export const earned = (w: Pick<VolunteerMonth, "month" | "days" | "prices">, thisMonth: string) =>
  w.month < thisMonth && w.days >= NEED.days && w.prices >= NEED.prices;
