"use client";

import { ChevronRightIcon, CircleCheckIcon, EyeIcon, InboxIcon, ListPlusIcon, ShieldAlertIcon, TagIcon, TagsIcon, UsersIcon, UserRoundPenIcon } from "lucide-react";
import Link from "next/link";
import { useCallback } from "react";
import { originsAction, trafficAction } from "@/app/admin/actions";
import { ErrorNote } from "@/components/captcha-box";
import { Panel } from "@/components/panel";
import { num, taka } from "@/lib/format";
import type { AdminOrigin, District, Product, Traffic } from "@/lib/types";
import { useAdmin } from "./admin-context";
import { DayChart } from "./day-chart";
import { sentAt, sentFrom } from "./origin";
import { Stat, Stats, Waiting } from "./parts";
import { useData } from "./use-list";

const TODO = [
  { key: "suspect", href: "/admin/fraud", label: "সন্দেহজনক দাম", icon: ShieldAlertIcon },
  { key: "flagged", href: "/admin/reports", label: "ভুল জানানো দাম", icon: TagsIcon },
  { key: "messages", href: "/admin/messages", label: "নতুন বার্তা", icon: InboxIcon },
  { key: "requests", href: "/admin/requests", label: "পণ্যের অনুরোধ", icon: ListPlusIcon },
] as const;
const more = "text-[15px] font-medium text-primary underline-offset-4 hover:underline";

export function Dashboard({ products, districts, today }: { products: Product[]; districts: District[]; today: string }) {
  const { overview: o, overviewError } = useAdmin();
  const { data: traffic, error } = useData<Traffic>(useCallback(() => trafficAction(30), []));
  const { data: latest } = useData<AdminOrigin[]>(useCallback(() => originsAction("all"), []));
  if (!o || !traffic) return overviewError || error ? <ErrorNote>{overviewError || error}</ErrorNote> : <Waiting />;
  const waiting = TODO.filter(({ key }) => o[key]);
  const before = (n: number, unit: string) => `গতকাল এই সময়ে ${num(n)}${unit}`;
  return (
    <div className="grid gap-4 sm:gap-5">
      <Stats>
        <Stat label="আজকের ভিজিটর" value={o.today.visitors} note={before(o.yesterday.visitors, " জন")} icon={UsersIcon} />
        <Stat label="পাতা দেখা" value={o.today.views} note={before(o.yesterday.views, "টি")} icon={EyeIcon} />
        <Stat label="জমা পড়া দাম" value={o.today.reports} note={before(o.yesterday.reports, "টি")} icon={TagIcon} />
        <Stat label="দাম দিয়েছেন" value={o.today.senders} note={before(o.yesterday.senders, " জন")} icon={UserRoundPenIcon} />
      </Stats>
      <div className="grid gap-4 sm:gap-5 xl:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
        <Panel title="রোজকার ভিজিটর" hint="গত ৩০ দিন" action={<Link href="/admin/visitors" className={more}>বিস্তারিত</Link>}><DayChart days={traffic.days} of="visitors" /></Panel>
        <Panel title="আপনার অপেক্ষায়">
          {!waiting.length && <p className="grid justify-items-center gap-2 py-10 text-center text-muted-foreground"><CircleCheckIcon className="size-8 text-primary" aria-hidden />সব দেখা হয়ে গেছে।</p>}
          <ul className="-mx-2 grid gap-1">
            {waiting.map(({ key, href, label, icon: Icon }) => (
              <li key={key}>
                <Link href={href} className="flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-muted">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground"><Icon className="size-5" aria-hidden /></span>
                  <span className="flex-1 font-medium">{label}</span>
                  <b className="text-xl tabular-nums">{num(o[key])}</b><ChevronRightIcon className="size-4 text-muted-foreground" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="রোজ কত দাম জমা পড়ে" hint="গত ৩০ দিন"><DayChart days={traffic.days} of="reports" /></Panel>
        <Panel title="সবশেষ জমা" action={<Link href="/admin/fraud?show=all" className={more}>সব দেখুন</Link>}>
          {latest && !latest.length && <p className="py-10 text-center text-muted-foreground">এখনো কেউ দাম দেয়নি।</p>}
          <ul className="divide-y">
            {latest?.slice(0, 5).map((r) => (
              <li key={r.id} className="flex items-start justify-between gap-3 py-2.5 first:pt-0">
                <span className="min-w-0 wrap-anywhere"><span className="font-medium">{products.find((p) => p.id === r.product_id)?.name_bn ?? r.product_id}</span>, {districts.find((d) => d.id === r.district_id)?.name_bn}
                  <span className="block text-sm text-muted-foreground">{sentAt(r, today)}{sentFrom(r, districts) && <><br />সংযোগ: {sentFrom(r, districts)}</>}</span></span>
                <span className="shrink-0"><b className="tabular-nums">{taka(r.unit_price)}</b><span className="text-sm text-muted-foreground">/{r.unit_bn}</span></span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
