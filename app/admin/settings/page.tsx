import type { Metadata } from "next";
import { AdminHeader } from "@/components/admin/parts";
import { Settings } from "@/components/admin/settings";

export const metadata: Metadata = { title: "সেটিংস ও ব্যাকআপ" };

export default function Page() {
  return (
    <>
      <AdminHeader title="সেটিংস ও ব্যাকআপ" />
      <Settings />
    </>
  );
}
