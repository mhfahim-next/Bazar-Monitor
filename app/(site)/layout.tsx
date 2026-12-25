import { Suspense } from "react";
import { CountVisit } from "@/components/count-visit";
import { SiteFrame } from "@/components/site-frame";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <SiteFrame>{children}<Suspense><CountVisit /></Suspense></SiteFrame>;
}
