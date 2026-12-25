import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { AdminHeader, Waiting } from "@/components/admin/parts";
import { Requests } from "@/components/admin/requests";
import { dhakaToday } from "@/lib/format";

export const metadata: Metadata = { title: "পণ্যের অনুরোধ" };
// Shown only after signing in, so Next.js cannot check it for instant navigation.
export const instant = false;

export default function Page() {
  return (
    <>
      <AdminHeader title="পণ্যের অনুরোধ">যে পণ্য তালিকায় নেই, কিন্তু মানুষ চেয়েছেন।</AdminHeader>
      <Suspense fallback={<Waiting />}><Content /></Suspense>
    </>
  );
}

async function Content() {
  await connection();
  return <Requests today={dhakaToday()} />;
}
