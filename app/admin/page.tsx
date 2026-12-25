import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Dashboard } from "@/components/admin/dashboard";
import { AdminHeader, Waiting } from "@/components/admin/parts";
import { listDistricts, listProducts } from "@/lib/db";
import { dhakaToday } from "@/lib/format";

export const metadata: Metadata = { title: "ড্যাশবোর্ড" };
// Shown only after signing in, so Next.js cannot check it for instant navigation.
export const instant = false;

export default function Page() {
  return (
    <>
      <AdminHeader title="ড্যাশবোর্ড" />
      <Suspense fallback={<Waiting />}><Content /></Suspense>
    </>
  );
}

async function Content() {
  await connection();
  const [products, districts] = await Promise.all([listProducts(), listDistricts()]);
  return <Dashboard products={products} districts={districts} today={dhakaToday()} />;
}
