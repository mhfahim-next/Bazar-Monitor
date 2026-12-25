import { PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { MyList, MyListLoading } from "@/components/my-list";
import { PageHeader } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import { hasDevice, listDistricts, listProducts } from "@/lib/db";
import { dhakaToday } from "@/lib/format";

export const metadata: Metadata = { title: "আমার দেওয়া দাম" };

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="আমার দেওয়া দাম" action={<Link href="/add" className={buttonVariants({ className: "max-sm:hidden" })}><PlusIcon aria-hidden />দাম দিন</Link>}>
        এই ডিভাইস থেকে যেগুলো দিয়েছেন। ভুল হলে মুছে আবার দিন।
      </PageHeader>
      <Suspense fallback={<MyListLoading />}><Mine /></Suspense>
    </div>
  );
}

async function Mine() {
  const [products, districts, known] = await Promise.all([listProducts(), listDistricts(), hasDevice()]);
  return <MyList products={products} districts={districts} today={dhakaToday()} known={known} />;
}
