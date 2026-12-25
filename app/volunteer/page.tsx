import { connection } from "next/server";
import { Suspense } from "react";
import { VolunteerPanel } from "@/components/volunteer/panel";
import { listDistricts, listProducts, priceOverview } from "@/lib/db";
import { dhakaToday } from "@/lib/format";

// Shown only after signing in, so Next.js cannot check it for instant navigation.
export const instant = false;

export default function Page() {
  return <Suspense fallback={<p className="p-10 text-center text-muted-foreground" role="status">আনা হচ্ছে…</p>}><Content /></Suspense>;
}

async function Content() {
  await connection();
  const [products, districts, prices] = await Promise.all([listProducts(), listDistricts(), priceOverview(null)]);
  return <VolunteerPanel products={products} districts={districts} prices={prices} today={dhakaToday()} />;
}
