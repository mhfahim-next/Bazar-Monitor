import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminApp } from "@/components/admin/admin-app";
import { Loading } from "@/components/loading";
import { PageHeader } from "@/components/page-header";
import { govStatus, listDistricts, listProducts, officialLatest } from "@/lib/db";
import { dhakaToday } from "@/lib/format";

export const metadata: Metadata = { title: "অ্যাডমিন", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="অ্যাডমিন" />
      <Suspense fallback={<Loading label="একটু অপেক্ষা করুন…" />}><Admin /></Suspense>
    </div>
  );
}

// Everything passed here is public. What only an admin may see is fetched after signing in.
async function Admin() {
  const [products, districts, official, gov] = await Promise.all([listProducts(), listDistricts(), officialLatest(), govStatus()]);
  return <AdminApp products={products} districts={districts} official={official} gov={gov} today={dhakaToday()} />;
}
