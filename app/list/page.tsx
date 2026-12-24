import type { Metadata } from "next";
import { Suspense } from "react";
import { Basket } from "@/components/basket";
import { DistrictSelect } from "@/components/district-select";
import { Loading } from "@/components/loading";
import { currentDistrict, listDistricts, listProducts, priceOverview } from "@/lib/db";

export const metadata: Metadata = { title: "বাজারের ফর্দ" };

export default function Page({ searchParams }: PageProps<"/list">) {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-bold sm:text-4xl">বাজারের ফর্দ</h1>
      <p className="mt-1 mb-4 text-muted-foreground">কী কী কিনবেন বেছে নিন, এখনকার দামে মোট কত লাগবে দেখুন। ফর্দ শুধু এই ডিভাইসে থাকে।</p>
      <Suspense fallback={<Loading />}><List searchParams={searchParams} /></Suspense>
    </div>
  );
}

async function List({ searchParams }: Pick<PageProps<"/list">, "searchParams">) {
  const district = await currentDistrict((await searchParams).district);
  const id = district?.id ?? null;
  const [districts, products, here, everywhere] = await Promise.all([
    listDistricts(), listProducts(), priceOverview(id), priceOverview(null),
  ]);
  return (
    <div className="grid gap-4">
      <div><DistrictSelect districts={districts} value={id} /></div>
      <Basket products={products} here={here} everywhere={everywhere} place={id} />
    </div>
  );
}
