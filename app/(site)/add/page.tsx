import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { PageHeader } from "@/components/page-header";
import { PriceForm } from "@/components/price-form";
import { today } from "@/lib/cache";
import { currentDistrict, listDistricts, listKinds, listProducts, priceOverview } from "@/lib/db";


export const metadata: Metadata = { title: "দাম দিন" };

export default function Page({ searchParams }: PageProps<"/add">) {
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="কত দিয়ে কিনলেন?" />
      <Suspense fallback={<Loading label="একটু অপেক্ষা করুন…" />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Form({ searchParams }: Pick<PageProps<"/add">, "searchParams">) {
  const query = await searchParams;
  const [products, districts, prices, district, kinds, day] = await Promise.all([
    listProducts(), listDistricts(), priceOverview(null, 14), currentDistrict(query.district), listKinds(), today(),
  ]);
  const product = products.find((p) => p.id === query.product);
  const unit = product?.units.find((u) => u === query.unit) ?? null;
  const kind = kinds.find((k) => k.product_id === product?.id && String(k.id) === query.kind)?.id ?? null;
  return (
    <PriceForm key={`${product?.id} ${unit} ${kind}`} products={products} kinds={kinds} districts={districts} prices={prices} today={day}
      initialProduct={product?.id ?? null} initialUnit={unit} initialKind={kind} initialDistrict={district?.id ?? null} />
  );
}
