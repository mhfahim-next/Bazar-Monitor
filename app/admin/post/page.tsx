import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { DailyPost } from "@/components/admin/daily-post";
import { AdminHeader, Waiting } from "@/components/admin/parts";
import { listDistricts, listProducts } from "@/lib/db";
import { SITE_URL } from "@/lib/hosts";

export const metadata: Metadata = { title: "ফেসবুকের ছবি" };
// Shown only after signing in, so Next.js cannot check it for instant navigation.
export const instant = false;

export default function Page() {
  return (
    <>
      <AdminHeader title="ফেসবুকের ছবি"><p>আজকের সরকারি দাম থেকে বানানো ছবি আর লেখা। নামিয়ে পেজে পোস্ট করুন।</p></AdminHeader>
      <Suspense fallback={<Waiting />}><Content /></Suspense>
    </>
  );
}

async function Content() {
  await connection();
  const [products, districts] = await Promise.all([listProducts(), listDistricts()]);
  return <DailyPost products={products} districts={districts} site={SITE_URL} />;
}
