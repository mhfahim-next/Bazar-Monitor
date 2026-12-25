import "server-only";
import { priceOverview } from "./db";
import { govPrices } from "./gov";
import { type PriceBook, buildPriceBook } from "./shopping-list";
import type { Product } from "./types";

const sources = async (place: string | null) => {
  const [buyers, gov] = await Promise.all([priceOverview(place), govPrices(place)]);
  return { buyers, official: gov?.prices ?? [] };
};

/** What everything costs in a district, or in the whole country for null. */
export async function priceBook(products: Product[], place: string | null): Promise<PriceBook> {
  const [here, country] = await Promise.all([sources(place), place ? sources(null) : null]);
  return buildPriceBook(products, here, country);
}
