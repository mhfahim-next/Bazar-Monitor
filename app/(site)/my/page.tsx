import { PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { MyList, MyListLoading } from "@/components/my-list";
import { PageHeader } from "@/components/page-header";
import { QuickLink } from "@/components/quick-link";
import { buttonVariants } from "@/components/ui/button";
import { today } from "@/lib/cache";
import { hasDevice, listDistricts, listProducts } from "@/lib/db";


export const metadata: Metadata = { title: "আমার দেওয়া দাম", robots: { index: false } };

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="আমার দেওয়া দাম" action={<QuickLink href="/add" className={buttonVariants({ className: "max-sm:hidden" })}><PlusIcon aria-hidden />দাম দিন</QuickLink>}>
        মাসে বাজারে কত খরচ হলো, আর এই ডিভাইস থেকে যেসব দাম দিয়েছেন।
      </PageHeader>
      <Suspense fallback={<MyListLoading />}><Mine /></Suspense>
    </div>
  );
}

async function Mine() {
  const known = await hasDevice();
  const [products, districts, day] = await Promise.all([listProducts(), listDistricts(), today()]);
  return <MyList products={products} districts={districts} today={day} known={known} />;
}
