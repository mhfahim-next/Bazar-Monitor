"use client";

import { CheckIcon, CopyIcon } from "lucide-react";
import { useState } from "react";
import { setVolunteerAction, volunteersAction } from "@/app/admin/actions";
import { ErrorNote } from "@/components/captcha-box";
import { Button } from "@/components/ui/button";
import { num, relativeDay } from "@/lib/format";
import type { AdminVolunteer, District } from "@/lib/types";
import { Waiting } from "./parts";
import { useList } from "./use-list";

const GROUPS = [["waiting", "অনুমোদনের অপেক্ষায়"], ["active", "কাজ করছেন"], ["stopped", "বন্ধ"]] as const;

export function Volunteers({ districts, today, link }: { districts: District[]; today: string; link: string }) {
  const { rows, setRows, error, run } = useList<AdminVolunteer>(volunteersAction);
  const placeOf = (id: string) => districts.find((d) => d.id === id)?.name_bn;
  const set = async (v: AdminVolunteer, status: "active" | "stopped") => {
    if (await run(setVolunteerAction(v.user_id, status))) setRows((all) => all!.map((x) => (x.user_id === v.user_id ? { ...x, status } : x)));
  };
  if (!rows) return error ? <ErrorNote>{error}</ErrorNote> : <Waiting />;
  return (
    <div className="grid gap-6">
      <Invite own={link} />
      <ErrorNote>{error}</ErrorNote>
      {!rows.length && <p className="rounded-2xl border bg-card px-6 py-10 text-center shadow-xs">এখনো কেউ যোগ দেননি। উপরের লিংকটা পাঠান।</p>}
      {GROUPS.map(([status, title]) => {
        const group = rows.filter((v) => v.status === status);
        return group.length > 0 && (
          <section key={status} className="grid gap-2.5">
            <h2 className="text-lg font-bold">{title} <span className="font-normal text-muted-foreground">({num(group.length)})</span></h2>
            <ul className="grid gap-2.5">
              {group.map((v) => (
                <li key={v.user_id} className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border bg-card p-4 shadow-xs">
                  <div className="min-w-56 flex-1 wrap-anywhere">
                    <p className="text-lg leading-tight font-semibold">{v.name}</p>
                    <p className="text-muted-foreground">{placeOf(v.district_id)} · {v.contact}</p>
                    <p className="text-sm text-muted-foreground">
                      {v.markets.length ? v.markets.map((m) => m.district_id === v.district_id ? m.name : `${m.name} (${placeOf(m.district_id)})`).join(", ") : `যোগ দিয়েছেন ${relativeDay(v.joined_on, today)}`}
                    </p>
                  </div>
                  {status !== "waiting" && (
                    <p className="text-sm text-muted-foreground"><b className="text-xl text-foreground tabular-nums">{num(v.week)}</b>টি দাম ৭ দিনে<br />
                      মোট {num(v.total)}{v.hidden > 0 && `, বাদ ${num(v.hidden)}`}{v.last_on && `, শেষ ${relativeDay(v.last_on, today)}`}</p>
                  )}
                  <div className="flex gap-2">
                    {status !== "active" && <Button size="sm" onClick={() => set(v, "active")}>{status === "waiting" ? "অনুমোদন দিন" : "আবার চালু করুন"}</Button>}
                    {status !== "stopped" && <Button size="sm" variant="outline" onClick={() => set(v, "stopped")}>{status === "waiting" ? "নেব না" : "বন্ধ করুন"}</Button>}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

/** The link to send to people. */
function Invite({ own }: { own: string }) {
  const [copied, setCopied] = useState(false);
  const link = own || `${location.origin}/volunteer`;
  const copy = () => navigator.clipboard.writeText(link).then(() => setCopied(true), () => {});
  return (
    <section className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-4 shadow-xs">
      <p className="min-w-56 flex-1 wrap-anywhere"><span className="block text-sm text-muted-foreground">এই লিংকটা ভলান্টিয়ারদের পাঠান</span><b>{link}</b></p>
      <Button size="sm" variant="secondary" onClick={copy}>{copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}{copied ? "কপি হয়েছে" : "কপি করুন"}</Button>
    </section>
  );
}
