import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { GovCollection } from "@/components/admin/gov-collection";
import { Official } from "@/components/admin/official";
import { AdminHeader, Waiting } from "@/components/admin/parts";
import { govStatus, listProducts, officialLatest } from "@/lib/db";
import { dhakaToday } from "@/lib/format";

export const metadata: Metadata = { title: "সরকারি দাম" };
// Shown only after signing in, so Next.js cannot check it for instant navigation.
export const instant = false;

export default function Page() {
  return (
    <>
      <AdminHeader title="সরকারি দাম" />
      <Suspense fallback={<Waiting />}><Content /></Suspense>
    </>
  );
}

async function Content() {
  await connection();
  const [products, official, gov] = await Promise.all([listProducts(), officialLatest(), govStatus()]);
  return <div className="grid gap-5"><GovCollection status={gov} /><Official products={products} saved={official} today={dhakaToday()} /></div>;
}
