import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { PriceForm } from "@/components/price-form";
import { currentDistrict, listDistricts, listProducts, priceOverview } from "@/lib/db";
import { dhakaToday } from "@/lib/format";

export const metadata: Metadata = { title: "দাম দিন" };

export default function Page({ searchParams }: PageProps<"/add">) {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-5 text-3xl font-bold sm:text-4xl">কত দিয়ে কিনলেন?</h1>
      <Suspense fallback={<Loading label="একটু অপেক্ষা করুন…" />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Form({ searchParams }: Pick<PageProps<"/add">, "searchParams">) {
  const query = await searchParams;
  const [products, districts, prices, district] = await Promise.all([
    listProducts(), listDistricts(), priceOverview(null, 14), currentDistrict(query.district),
  ]);
  const product = products.find((p) => p.id === query.product);
  const unit = product?.units.find((u) => u === query.unit) ?? null;
  return (
    <PriceForm key={`${product?.id} ${unit}`} products={products} districts={districts} prices={prices} today={dhakaToday()}
      initialProduct={product?.id ?? null} initialUnit={unit} initialDistrict={district?.id ?? null} />
  );
}
