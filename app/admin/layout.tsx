import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";

export const metadata: Metadata = { title: { default: "অ্যাডমিন", template: "%s | অ্যাডমিন" }, robots: { index: false, follow: false } };

// Everything the pages here pass on is public. What only an admin may see is fetched after signing in.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
