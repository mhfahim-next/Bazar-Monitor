import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { MyList } from "@/components/my-list";
import { listDistricts, listProducts } from "@/lib/db";
import { dhakaToday } from "@/lib/format";

export const metadata: Metadata = { title: "আমার দেওয়া দাম" };

export default function Page() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-bold sm:text-4xl">আমার দেওয়া দাম</h1>
      <p className="mt-1 mb-5 text-muted-foreground">এই ডিভাইস থেকে যেগুলো দিয়েছেন। ভুল হলে মুছে আবার দিন।</p>
      <Suspense fallback={<Loading label="তালিকা আনা হচ্ছে…" />}><Mine /></Suspense>
    </div>
  );
}

async function Mine() {
  const [products, districts] = await Promise.all([listProducts(), listDistricts()]);
  return <MyList products={products} districts={districts} today={dhakaToday()} />;
}
