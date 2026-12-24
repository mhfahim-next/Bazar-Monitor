"use client";

import { Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { deleteReportAction, myReportsAction } from "@/app/actions";
import { num, relativeDay, taka } from "@/lib/format";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import type { District, MyReport, Product } from "@/lib/types";
import { ProductIcon } from "./product-icon";
import { placeOf } from "./recent-list";

export function MyList({ products, districts, today }: { products: Product[]; districts: District[]; today: string }) {
  const [rows, setRows] = useState<MyReport[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [asking, setAsking] = useState<MyReport | null>(null);
  useEffect(() => {
    let live = true;
    myReportsAction().then((r) => live && setRows(r), () => live && setFailed(true));
    return () => { live = false; };
  }, []);

  if (failed) return <p className="font-medium text-destructive" role="alert">কাজটা হয়নি। পেজটা রিফ্রেশ করে আবার চেষ্টা করুন।</p>;
  if (!rows) return <p className="py-6 text-muted-foreground" role="status">তালিকা আনা হচ্ছে…</p>;
  if (!rows.length) {
    return (
      <div className="grid justify-items-center gap-4 rounded-2xl border bg-card px-6 py-10 text-center">
        <p className="text-lg">এই ডিভাইস থেকে এখনো কোনো দাম দেননি।</p>
        <Link href="/add" className={buttonVariants()}>প্রথম দামটা দিন</Link>
      </div>
    );
  }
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
      <ul className="grid gap-2.5">
        {rows.map((r) => {
          const p = products.find((x) => x.id === r.product_id);
          return (
            <li key={r.id} className="flex items-center gap-3 rounded-2xl border bg-card p-2.5">
              {p && <ProductIcon id={p.picture} category={p.category_id} />}
              <div className="min-w-0 flex-1 wrap-anywhere">
                <Link href={`/product/${r.product_id}?district=${r.district_id}&unit=${r.unit_bn}`} className="text-lg leading-tight font-semibold hover:underline">{p?.name_bn}</Link>
                <p className="text-sm text-muted-foreground">{placeOf(r, districts)} · {relativeDay(r.bought_on, today)}</p>
                <p className="text-sm text-muted-foreground">{num(r.quantity, 3)} {r.unit_bn}, মোট {taka(r.total_price)}</p>
              </div>
              <p className="whitespace-nowrap"><b className="text-xl tabular-nums">{taka(r.unit_price)}</b><span className="text-sm text-muted-foreground">/{r.unit_bn}</span></p>
              <Button type="button" variant="ghost" size="icon" aria-label={`${p?.name_bn} মুছুন`} onClick={() => setAsking(r)}>
                <Trash2Icon className="size-5 text-muted-foreground" aria-hidden />
              </Button>
            </li>
          );
        })}
      </ul>
      <AlertDialog open={!!asking} onOpenChange={(open: boolean) => !open && setAsking(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-bold">{nameOf(asking)}-এর দামটা মুছবেন?</AlertDialogTitle>
            <AlertDialogDescription className="text-base">সবার তালিকা থেকেও চলে যাবে। আর ফেরানো যাবে না।</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>থাক</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/85" onClick={() => asking && remove(asking.id)}>মুছে ফেলুন</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
