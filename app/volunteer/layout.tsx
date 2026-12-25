import type { Metadata } from "next";
import { VOLUNTEER_HOST, originOf } from "@/lib/hosts";

export const metadata: Metadata = {
  // Otherwise the picture shown on Facebook would name the main site's address.
  ...(VOLUNTEER_HOST && { metadataBase: new URL(originOf(VOLUNTEER_HOST)) }),
  title: { absolute: "ভলান্টিয়ার প্যানেল | বাজার মনিটর" },
  description: "আপনার বাজারের দাম লিখুন।",
  robots: { index: false, follow: false },
};

// On purpose without the site's menu and without a link to the site: volunteers get only this.
export default function VolunteerLayout({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-1 flex-col bg-muted/50">{children}</div>;
}
