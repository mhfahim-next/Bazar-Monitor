import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { GovReviews } from "@/components/admin/gov-review";
import { Waiting } from "@/components/admin/parts";
import { listDistricts, listProducts } from "@/lib/db";
import { GOV_PAGE } from "@/lib/gov";

export const metadata: Metadata = { title: "রিভিউ" };
// Shown only after signing in, so Next.js cannot check it for instant navigation.
export const instant = false;

export default function Page() {
  return <Suspense fallback={<Waiting />}><Content /></Suspense>;
}

async function Content() {
  await connection();
  const [products, districts] = await Promise.all([listProducts(), listDistricts()]);
  return <GovReviews products={products} districts={districts} source={GOV_PAGE} />;
}
