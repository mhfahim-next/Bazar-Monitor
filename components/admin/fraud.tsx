"use client";

import { ArrowRightIcon } from "lucide-react";
import { useCallback, useState } from "react";
import { originsAction, removeSenderAction, reviewAction } from "@/app/admin/actions";
import { ErrorNote } from "@/components/captcha-box";
import { Panel } from "@/components/panel";
import { ProductIcon } from "@/components/product-icon";
import { placeOf } from "@/components/recent-list";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { num, relativeDay, taka } from "@/lib/format";
import type { AdminOrigin, District, Product } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DEVICES, sentAt, sentFrom, senderName, Signs } from "./origin";
import { AdminHeader, Waiting } from "./parts";
import { useList } from "./use-list";

type Lists = { products: Product[]; districts: District[]; today: string };

export function Fraud({ show, ...lists }: Lists & { show: string }) {
  const [kind, setKind] = useState(show);
  return (
    <>
      <AdminHeader title="সন্দেহজনক দাম" action={
        <ToggleGroup aria-label="কোন দামগুলো" className="rounded-xl border bg-card p-1" value={[kind]} onValueChange={(v: string[]) => v[0] && setKind(v[0])}>
          <ToggleGroupItem value="suspect">সন্দেহজনক</ToggleGroupItem><ToggleGroupItem value="all">সব দাম</ToggleGroupItem>
        </ToggleGroup>
      }>
        <p>কে কোন জেলার দাম দিলেন, আর আসলে কোথা থেকে দিলেন, দুটো মিলিয়ে দেখা। গত ৩০ দিনের।</p>
      </AdminHeader>
      <div className="grid gap-4">
        <Rows key={kind} kind={kind} {...lists} />
        <Panel title="লক্ষণ মানেই প্রমাণ নয়">
          <ul className="grid list-disc gap-1.5 pl-5 text-muted-foreground marker:text-border">
            <li>জায়গাটা ইন্টারনেট সংযোগ থেকে আন্দাজ করা, GPS নয়। মোবাইল ডেটায় অন্য জেলার মানুষকেও অনেক সময় ঢাকায় দেখায়, আর VPN চালালে অন্য দেশ দেখাতে পারে।</li>
            <li>তাই কোনো দাম নিজে থেকে বাদ যায় না। লাল লক্ষণ বেশি গুরুত্বপূর্ণ। একটা দামে কয়েকটা লক্ষণ একসঙ্গে থাকলে ভালো করে দেখুন।</li>
            <li>“প্রেরক” একটা বানানো ছোট নাম। একই মানুষের দামগুলো চেনার জন্য, আসল পরিচয় নয়।</li>
          </ul>
        </Panel>
      </div>
    </>
  );
}

function Rows({ kind, products, districts, today }: Lists & { kind: string }) {
  const load = useCallback(() => originsAction(kind), [kind]);
  const { rows, setRows, error, run, reload } = useList<AdminOrigin>(load);
  const [asking, setAsking] = useState<AdminOrigin | null>(null);
  const review = async (r: AdminOrigin, hide: boolean) => {
    if (!(await run(reviewAction(r.id, hide)))) return;
    setRows((all) => kind === "all" ? all!.map((x) => x.id === r.id ? { ...x, hidden: hide } : x) : all!.filter((x) => x.id !== r.id));
  };
  const removeSender = async (r: AdminOrigin) => {
    setAsking(null);
    if (await run(removeSenderAction(r.id))) reload();
  };
  if (!rows) return error ? <ErrorNote>{error}</ErrorNote> : <Waiting />;
  return (
    <>
      <ErrorNote>{error}</ErrorNote>
      {!rows.length && <p className="rounded-2xl border bg-card px-6 py-12 text-center shadow-xs">{kind === "all" ? "গত ৩০ দিনে কেউ দাম দেয়নি।" : "সন্দেহজনক কোনো দাম নেই।"}</p>}
      <ul className="grid gap-3">
        {rows.map((r) => {
          const p = products.find((x) => x.id === r.product_id);
          const from = sentFrom(r, districts);
          return (
            <li key={r.id} className="grid gap-3 rounded-2xl border bg-card p-4 shadow-xs">
              <div className="flex flex-wrap items-start gap-3">
                {p && <ProductIcon id={p.picture} category={p.category_id} className="size-11" />}
                <div className="min-w-44 flex-1 wrap-anywhere">
                  <p className="text-lg leading-tight font-semibold">{p?.name_bn ?? r.product_id} <span className="tabular-nums">{taka(r.unit_price)}</span><span className="text-sm font-normal text-muted-foreground">/{r.unit_bn}</span></p>
                  <p className="text-sm text-muted-foreground">
                    {r.usual !== null && <>সাধারণত {taka(r.usual)} · </>}কেনা {relativeDay(r.bought_on, today)} · {num(r.quantity, 3)} {r.unit_bn}, মোট {taka(r.total_price)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {r.hidden
                    ? <Button size="sm" variant="secondary" onClick={() => review(r, false)}>ফিরিয়ে আনুন</Button>
                    : <>
                      {kind !== "all" && <Button size="sm" variant="secondary" onClick={() => review(r, false)}>ঠিক আছে</Button>}
                      <Button size="sm" variant="destructive" onClick={() => review(r, true)}>বাদ দিন</Button>
                    </>}
                </div>
              </div>
              <dl className="grid items-center gap-x-4 gap-y-2 rounded-xl bg-muted/60 p-3 sm:grid-cols-[1fr_auto_1fr]">
                <div><dt className="text-sm text-muted-foreground">যে জায়গার দাম বলেছেন</dt><dd className="font-medium wrap-anywhere">{placeOf(r, districts)}</dd></div>
                <ArrowRightIcon className="hidden size-4 text-muted-foreground sm:block" aria-hidden />
                <div><dt className="text-sm text-muted-foreground">যেখান থেকে দিয়েছেন (আনুমানিক)</dt><dd className={cn("font-medium", !from && "font-normal text-muted-foreground")}>{from ?? "জানা যায়নি"}</dd></div>
              </dl>
              {r.signs.length > 0 && <Signs signs={r.signs} />}
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <p>{[sentAt(r, today), r.device && `${DEVICES[r.device]}, ${r.browser}, ${r.os}`, senderName(r), r.hidden && "এখন বাদ দেওয়া আছে"].filter(Boolean).join(" · ")}</p>
                {r.sender && r.sender_reports > 1 && !r.hidden && <button type="button" onClick={() => setAsking(r)} className="font-medium text-destructive underline-offset-4 hover:underline">এই প্রেরকের সব দাম বাদ দিন</button>}
              </div>
            </li>
          );
        })}
      </ul>
      <AlertDialog open={!!asking} onOpenChange={(o) => !o && setAsking(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>প্রেরক {asking?.sender}-এর সব দাম বাদ দেবেন?</AlertDialogTitle>
            <AlertDialogDescription>এই মানুষটার দেওয়া {num(asking?.sender_reports ?? 0)}টি দামই হিসাব থেকে বাদ যাবে। পরে “দাম যাচাই” থেকে একটা একটা করে ফেরানো যাবে, একসঙ্গে নয়।</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>থাক</AlertDialogCancel><AlertDialogAction variant="destructive" onClick={() => removeSender(asking!)}>সব বাদ দিন</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
