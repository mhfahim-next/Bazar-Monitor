import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/hosts";

/** Pages that must stay out of search results say so themselves (robots in their metadata). Here only the endless choices of one page are left out. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: ["/*?*days=", "/*?*gov=", "/add?", "/visit"] }, sitemap: `${SITE_URL}/sitemap.xml` };
}
