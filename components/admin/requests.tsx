"use client";

import Link from "next/link";
import { closeRequestAction, requestsAction } from "@/app/admin/actions";
import { ErrorNote } from "@/components/captcha-box";
import { Button, buttonVariants } from "@/components/ui/button";
import { num, relativeDay } from "@/lib/format";
import type { AdminRequest } from "@/lib/types";
import { Waiting } from "./parts";
import { useList } from "./use-list";

export function Requests({ today }: { today: string }) {
  const { rows, setRows, error, run } = useList<AdminRequest>(requestsAction);
  const close = async (key: string) => {
    if (await run(closeRequestAction(key))) setRows((all) => all!.filter((r) => r.key !== key));
  };
  if (!rows) return error ? <ErrorNote>{error}</ErrorNote> : <Waiting />;
  return (
    <>
      <ErrorNote>{error}</ErrorNote>
      {!rows.length && <p className="rounded-2xl bg-card shadow-xs border px-6 py-10 text-center">নতুন কোনো পণ্যের অনুরোধ নেই।</p>}
      <ul className="grid gap-2.5">
        {rows.map((r) => (
          <li key={r.key} className="flex flex-wrap items-center gap-3 rounded-2xl bg-card shadow-xs border p-3.5">
            <div className="min-w-40 flex-1 wrap-anywhere">
              <p className="text-lg font-semibold">{r.name}</p>
              <p className="text-sm text-muted-foreground">{num(r.people)} জন চেয়েছেন, শেষবার {relativeDay(r.last_on, today)}</p>
            </div>
            <Link href={`/admin/products?name=${encodeURIComponent(r.name)}`} className={buttonVariants({ size: "sm", variant: "secondary" })}>যোগ করুন</Link>
            <Button size="sm" variant="outline" onClick={() => close(r.key)}>দেখা হয়েছে</Button>
          </li>
        ))}
      </ul>
    </>
  );
}
