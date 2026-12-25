"use client";

import { PlusIcon, TagIcon, Trash2Icon } from "lucide-react";
import { useEffect, useState } from "react";
import { deleteReportAction, myReportsAction } from "@/app/actions";
import { num, relativeDay, taka } from "@/lib/format";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { District, MyReport, Product } from "@/lib/types";
import { useLeave } from "@/lib/use-leave";
import { ProductIcon } from "./product-icon";
import { placeOf } from "./recent-list";
import { QuickLink } from "@/components/quick-link";

/** `known`: this device has given prices before. Without that there is nothing to wait for, so the empty page shows at once. */
export function MyList({ products, districts, today, known }: { products: Product[]; districts: District[]; today: string; known: boolean }) {
  const [rows, setRows] = useState<MyReport[] | null>(known ? null : []);
  const [failed, setFailed] = useState(false);
  const [asking, setAsking] = useState<MyReport | null>(null);
  useLeave(() => setAsking(null));
  useEffect(() => {
    let live = true;
    myReportsAction().then((r) => live && setRows(r), () => live && setFailed(true));
    return () => { live = false; };
  }, []);

  if (failed) return <p className="font-medium text-destructive" role="alert">কাজটা হয়নি। পেজটা রিফ্রেশ করে আবার চেষ্টা করুন।</p>;
  if (!rows) return <MyListLoading />;
  if (!rows.length) {
    return (
      <div className="grid justify-items-center gap-2 rounded-2xl bg-card px-6 py-12 text-center shadow-xs border">
        <span className="mb-2 grid size-16 place-items-center rounded-full bg-secondary text-primary"><TagIcon className="size-8" aria-hidden /></span>
        <p className="text-xl font-semibold">এখনো কোনো দাম দেননি</p>
        <p className="max-w-[40ch] text-muted-foreground">আজ যা কিনেছেন তার দামটা লিখুন। আপনার জেলার অন্যরা বাজারে যাওয়ার আগেই জানতে পারবেন।</p>
        <QuickLink href="/add" className={buttonVariants({ size: "lg", className: "mt-3" })}><PlusIcon aria-hidden />প্রথম দামটা দিন</QuickLink>
      </div>
    );
  }
  // Not Map.groupBy: phones from before 2024 do not have it.
  const days = [...new Set(rows.map((r) => r.bought_on))].sort().reverse().map((day) => [day, rows.filter((r) => r.bought_on === day)] as const);
  const nameOf = (r: MyReport | null) => products.find((x) => x.id === r?.product_id)?.name_bn;
  const remove = async (id: number) => {
    setAsking(null);
    try {
      await deleteReportAction(id);
      setRows((all) => all!.filter((r) => r.id !== id));
    } catch { setFailed(true); }
  };
  return (
    <>
      <dl className="mb-6 grid grid-cols-3 gap-2.5 sm:gap-4">
        <Stat label="দাম দিয়েছেন">{num(rows.length)}টি</Stat>
        <Stat label="আলাদা পণ্য">{num(new Set(rows.map((r) => r.product_id)).size)}টি</Stat>
        <Stat label="সবশেষ">{relativeDay(days[0][0], today)}</Stat>
      </dl>
      <div className="grid gap-6">
        {days.map(([day, reports]) => (
          <section key={day} aria-label={relativeDay(day, today)}>
            <h2 className="mb-2 px-1 font-semibold text-muted-foreground">{relativeDay(day, today)}</h2>
            <ul className="divide-y overflow-hidden rounded-2xl bg-card shadow-xs border">
              {reports.map((r) => {
                const p = products.find((x) => x.id === r.product_id);
                return (
                  <li key={r.id} className="flex items-center gap-3 p-3 pr-1.5 sm:pl-4">
                    {p && <ProductIcon id={p.picture} category={p.category_id} className="size-12" />}
                    <div className="min-w-0 flex-1 wrap-anywhere">
                      <QuickLink href={`/product/${r.product_id}?district=${r.district_id}&unit=${r.unit_bn}`} className="text-[17px] leading-tight font-semibold underline-offset-4 hover:underline">{p?.name_bn}</QuickLink>
                      {r.kind_bn && <p className="text-sm">{r.kind_bn}</p>}
                      <p className="text-sm text-muted-foreground">{placeOf(r, districts)}</p>
                    </div>
                    <div className="text-right whitespace-nowrap">
                      <p><b className="text-xl tabular-nums">{taka(r.unit_price)}</b><span className="text-sm text-muted-foreground">/{r.unit_bn}</span></p>
                      {r.quantity !== 1 && <p className="text-sm text-muted-foreground">{num(r.quantity, 3)} {r.unit_bn}, মোট {taka(r.total_price)}</p>}
                    </div>
                    <Button type="button" variant="ghost" size="icon" aria-label={`${p?.name_bn} মুছুন`} onClick={() => setAsking(r)}>
                      <Trash2Icon className="size-4.5 text-muted-foreground" aria-hidden />
                    </Button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      <AlertDialog open={!!asking} onOpenChange={(open: boolean) => !open && setAsking(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-bold">{nameOf(asking)}-এর দামটা মুছবেন?</AlertDialogTitle>
            <AlertDialogDescription className="text-base">সবার তালিকা থেকেও চলে যাবে। আর ফেরানো যাবে না।</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>থাক</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-white dark:text-[#2a0805] hover:bg-destructive/85" onClick={() => asking && remove(asking.id)}>মুছে ফেলুন</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export const MyListLoading = () => (
  <div role="status" aria-label="তালিকা আনা হচ্ছে" className="grid gap-6">
    <div className="grid grid-cols-3 gap-2.5 sm:gap-4">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}</div>
    <Skeleton className="h-56 rounded-2xl" />
  </div>
);

const Stat = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex flex-col-reverse justify-end rounded-2xl bg-card p-3.5 shadow-xs border sm:p-4">
    <dt className="text-sm text-muted-foreground">{label}</dt>
    <dd className="text-xl leading-tight font-bold sm:text-2xl">{children}</dd>
  </div>
);
