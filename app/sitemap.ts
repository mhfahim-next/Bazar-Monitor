import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { listDistricts, listProducts } from "@/lib/db";
import { govPrices } from "@/lib/gov";
import { SITE_URL } from "@/lib/hosts";

/** The pages search engines should know: every district's list and every product. The products of each district are found from there. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Made when it is asked for: were it part of the build, a database that is down for a minute would stop the whole site from being published.
  await connection();
  const [districts, products, gov] = await Promise.all([listDistricts(), listProducts(), govPrices(null)]);
  const newest = gov?.prices.map((p) => p.on_date).sort().at(-1);
  const page = (path: string, lastModified?: string) => ({ url: `${SITE_URL}${path}`, ...(lastModified && { lastModified }) });
  const priced = new Map(gov?.prices.map((p) => [p.product_id, p.on_date]));
  return [
    page("/", newest), ...districts.map((d) => page(`/?district=${d.id}`, newest)),
    ...products.map((p) => page(`/product/${p.id}`, priced.get(p.id))),
    page("/cost", newest), page("/about"), page("/contact"),
  ];
}
