import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminHeader, Waiting } from "@/components/admin/parts";
import { Volunteers } from "@/components/admin/volunteers";
import { listDistricts } from "@/lib/db";
import { dhakaToday } from "@/lib/format";
import { VOLUNTEER_HOST, originOf } from "@/lib/hosts";

export const metadata: Metadata = { title: "ভলান্টিয়ার" };
// Shown only after signing in, so Next.js cannot check it for instant navigation.
export const instant = false;

export default function Page() {
  return (
    <>
      <AdminHeader title="ভলান্টিয়ার">যাঁরা বাজার ধরে দাম লেখেন। অনুমোদন না দিলে কেউ দাম দিতে পারেন না।</AdminHeader>
      <Suspense fallback={<Waiting />}><Content /></Suspense>
    </>
  );
}

async function Content() {
  await connection();
  return <Volunteers districts={await listDistricts()} today={dhakaToday()} link={VOLUNTEER_HOST && originOf(VOLUNTEER_HOST)} />;
}
