import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { Messages } from "@/components/admin/messages";
import { AdminHeader, Waiting } from "@/components/admin/parts";
import { dhakaToday } from "@/lib/format";

export const metadata: Metadata = { title: "বার্তা" };
// Shown only after signing in, so Next.js cannot check it for instant navigation.
export const instant = false;

export default function Page() {
  return (
    <>
      <AdminHeader title="বার্তা">যোগাযোগ পাতা থেকে পাঠানো।</AdminHeader>
      <Suspense fallback={<Waiting />}><Content /></Suspense>
    </>
  );
}

async function Content() {
  await connection();
  return <Messages today={dhakaToday()} />;
}
