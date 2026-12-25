import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminHeader, Waiting } from "@/components/admin/parts";
import { Reports } from "@/components/admin/reports";
import { listDistricts, listProducts } from "@/lib/db";
import { dhakaToday } from "@/lib/format";

export const metadata: Metadata = { title: "দাম যাচাই" };
// Shown only after signing in, so Next.js cannot check it for instant navigation.
export const instant = false;

export default function Page() {
  return (
    <>
      <AdminHeader title="দাম যাচাই">ভুল জানানো বা অস্বাভাবিক দাম দেখে ঠিক করুন, রাখবেন না বাদ দেবেন।</AdminHeader>
      <Suspense fallback={<Waiting />}><Content /></Suspense>
    </>
  );
}

async function Content() {
  await connection();
  const [products, districts] = await Promise.all([listProducts(), listDistricts()]);
  return <Reports products={products} districts={districts} today={dhakaToday()} />;
}
