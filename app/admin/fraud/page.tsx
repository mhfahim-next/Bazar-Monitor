import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Fraud } from "@/components/admin/fraud";
import { Waiting } from "@/components/admin/parts";
import { listDistricts, listProducts } from "@/lib/db";
import { dhakaToday } from "@/lib/format";

export const metadata: Metadata = { title: "সন্দেহজনক দাম" };
// Shown only after signing in, so Next.js cannot check it for instant navigation.
export const instant = false;

export default function Page({ searchParams }: PageProps<"/admin/fraud">) {
  return (
    <>
      <Suspense fallback={<Waiting />}><Content searchParams={searchParams} /></Suspense>
    </>
  );
}

async function Content({ searchParams }: Pick<PageProps<"/admin/fraud">, "searchParams">) {
  await connection();
  const [products, districts, { show }] = await Promise.all([listProducts(), listDistricts(), searchParams]);
  return <Fraud products={products} districts={districts} today={dhakaToday()} show={show === "all" ? "all" : "suspect"} />;
}
