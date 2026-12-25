"use client";

import { closeMessageAction, messagesAction } from "@/app/admin/actions";
import { ErrorNote } from "@/components/captcha-box";
import { Button } from "@/components/ui/button";
import { relativeDay } from "@/lib/format";
import type { AdminMessage } from "@/lib/types";
import { useList } from "./use-list";

export function Messages({ today, onLost }: { today: string; onLost: () => void }) {
  const { rows, setRows, error, run } = useList<AdminMessage>(messagesAction, onLost);
  const close = async (id: number) => {
    if (await run(closeMessageAction(id))) setRows((all) => all!.filter((r) => r.id !== id));
  };
  if (!rows) return error ? <ErrorNote>{error}</ErrorNote> : <p className="text-muted-foreground" role="status">আনা হচ্ছে…</p>;
  return (
    <>
      <ErrorNote>{error}</ErrorNote>
      {!rows.length && <p className="rounded-2xl bg-card px-6 py-10 text-center shadow-xs border">নতুন কোনো বার্তা নেই।</p>}
      <ul className="grid gap-2.5">
        {rows.map((m) => (
          <li key={m.id} className="grid gap-3 rounded-2xl bg-card p-4 shadow-xs border">
            <p className="wrap-anywhere whitespace-pre-wrap">{m.message}</p>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
              <p className="min-w-0 text-sm wrap-anywhere text-muted-foreground">
                {m.name ?? "নাম দেননি"}, {relativeDay(m.sent_on, today)}
                {m.contact && <><br />উত্তর দিতে: <span className="font-medium text-foreground select-all">{m.contact}</span></>}
              </p>
              <Button size="sm" variant="outline" onClick={() => close(m.id)}>দেখা হয়েছে</Button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
