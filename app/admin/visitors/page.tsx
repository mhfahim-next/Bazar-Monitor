import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Waiting } from "@/components/admin/parts";
import { Visitors } from "@/components/admin/visitors";
import { listDistricts, listProducts } from "@/lib/db";

export const metadata: Metadata = { title: "ভিজিটর" };
// Shown only after signing in, so Next.js cannot check it for instant navigation.
export const instant = false;

export default function Page() {
  return (
    <>
      <Suspense fallback={<Waiting />}><Content /></Suspense>
    </>
  );
}

async function Content() {
  await connection();
  const [products, districts] = await Promise.all([listProducts(), listDistricts()]);
  return <Visitors products={products} districts={districts} />;
}
