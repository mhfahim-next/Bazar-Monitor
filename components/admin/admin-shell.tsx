"use client";

import { Dialog as Drawer } from "@base-ui/react/dialog";
import {
  ArrowUpRightIcon, ChartLineIcon, ImageIcon, InboxIcon, LandmarkIcon, LayoutDashboardIcon, ListPlusIcon, LogOutIcon, MenuIcon, PackageIcon, ScanSearchIcon, SettingsIcon, ShieldAlertIcon, TagsIcon, UsersIcon, XIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { overviewAction, reportsAction } from "@/app/admin/actions";
import icon from "@/app/icon.svg";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/velora/theme-toggle";
import { signOut } from "@/lib/account";
import { ADMIN_COOKIE, isDemo } from "@/lib/config";
import { num } from "@/lib/format";
import type { AdminOverview } from "@/lib/types";
import { AdminContext, type AdminShared } from "./admin-context";
import { SignIn } from "./sign-in";

type Waiting = "flagged" | "suspect" | "messages" | "requests" | "volunteers" | "gov";
const MENU: { title: string; links: { href: string; label: string; icon: typeof TagsIcon; count?: Waiting }[] }[] = [
  { title: "এক নজরে", links: [
    { href: "/admin", label: "ড্যাশবোর্ড", icon: LayoutDashboardIcon },
    { href: "/admin/visitors", label: "ভিজিটর", icon: ChartLineIcon },
  ] },
  { title: "যাচাই", links: [
    { href: "/admin/review", label: "রিভিউ", icon: ScanSearchIcon, count: "gov" },
    { href: "/admin/fraud", label: "সন্দেহজনক দাম", icon: ShieldAlertIcon, count: "suspect" },
    { href: "/admin/reports", label: "দাম যাচাই", icon: TagsIcon, count: "flagged" },
  ] },
  { title: "মানুষের কথা", links: [
    { href: "/admin/volunteers", label: "ভলান্টিয়ার", icon: UsersIcon, count: "volunteers" },
    { href: "/admin/messages", label: "বার্তা", icon: InboxIcon, count: "messages" },
    { href: "/admin/requests", label: "পণ্যের অনুরোধ", icon: ListPlusIcon, count: "requests" },
  ] },
  { title: "তালিকা", links: [
    { href: "/admin/products", label: "পণ্য", icon: PackageIcon },
    { href: "/admin/official", label: "সরকারি দাম", icon: LandmarkIcon },
  ] },
  { title: "সাইট", links: [
    { href: "/admin/post", label: "ফেসবুকের ছবি", icon: ImageIcon },
    { href: "/admin/settings", label: "সেটিংস ও ব্যাকআপ", icon: SettingsIcon },
  ] },
];

/** The admin's own frame: a menu at the side, or behind a button on a phone, and nothing until an admin has signed in. */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<"checking" | "out" | "in">("checking");
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [overviewError, setOverviewError] = useState("");
  const [open, setOpen] = useState(false);

  const lost = useCallback(() => setState("out"), []);
  const refresh = useCallback(async () => {
    const res = await overviewAction().catch(() => null);
    if (res?.data) setOverview(res.data);
    setOverviewError(res ? res.error ?? "" : "ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।");
  }, []);
  const check = useCallback(async () => {
    const res = await reportsAction("flagged").catch(() => ({ signedOut: true }));
    setState(res.signedOut ? "out" : "in");
    if (!res.signedOut) refresh();
    return !res.signedOut;
  }, [refresh]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the state is set after the server has answered
  useEffect(() => { check(); }, [check]);
  const shared = useMemo<AdminShared>(() => ({ overview, overviewError, refresh, lost }), [overview, overviewError, refresh, lost]);

  if (state !== "in") return (
    <main className="grid min-h-dvh place-items-center bg-muted/50 px-4 py-10">
      {state === "checking" ? <p className="text-muted-foreground" role="status">দেখা হচ্ছে…</p> : (
        <div className="grid w-full max-w-md gap-6">
          <div className="grid justify-items-center gap-3 text-center">
            <Image src={icon} alt="" width={48} height={48} unoptimized />
            <h1 className="text-2xl font-bold">অ্যাডমিন প্যানেল</h1>
          </div>
          <SignIn onDone={check} />
          <Link href="/" className="justify-self-center text-muted-foreground underline-offset-4 hover:underline">সাইটে ফিরে যান</Link>
        </div>
      )}
    </main>
  );

  const menu = <Menu overview={overview} onPick={() => setOpen(false)} onSignOut={() => signOut(ADMIN_COOKIE).then(lost)} />;
  return (
    <AdminContext value={shared}>
      <div className="flex-1 bg-muted/50 lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
        <aside className="sticky top-0 hidden h-dvh border-r bg-card lg:block">{menu}</aside>
        <div className="min-w-0">
          <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-card/90 px-3 backdrop-blur lg:hidden">
            <Drawer.Root open={open} onOpenChange={setOpen}>
              <Drawer.Trigger render={<Button variant="ghost" size="icon" aria-label="মেনু খুলুন" />}><MenuIcon className="size-6" aria-hidden /></Drawer.Trigger>
              <Drawer.Portal>
                <Drawer.Backdrop className="fixed inset-0 z-50 bg-black/40 data-open:animate-in data-open:fade-in-0" />
                <Drawer.Popup className="fixed inset-y-0 left-0 z-50 w-[min(18rem,85vw)] border-r bg-card shadow-xl outline-none data-open:animate-in data-open:slide-in-from-left">
                  <Drawer.Title className="sr-only">অ্যাডমিন মেনু</Drawer.Title>
                  <Drawer.Close render={<Button variant="ghost" size="icon" aria-label="মেনু বন্ধ করুন" className="absolute top-2.5 right-2" />}><XIcon className="size-5" aria-hidden /></Drawer.Close>
                  {menu}
                </Drawer.Popup>
              </Drawer.Portal>
            </Drawer.Root>
            <span className="font-bold">অ্যাডমিন</span>
          </header>
          <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-16 sm:px-6 lg:px-8 lg:pt-8">{children}</main>
        </div>
      </div>
    </AdminContext>
  );
}

function Menu({ overview, onPick, onSignOut }: { overview: AdminOverview | null; onPick: () => void; onSignOut: () => void }) {
  const path = usePathname();
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center gap-2.5 px-5">
        <Image src={icon} alt="" width={32} height={32} unoptimized />
        <p className="leading-tight font-bold">বাজার মনিটর<span className="block text-sm font-normal text-muted-foreground">অ্যাডমিন প্যানেল</span></p>
      </div>
      <nav aria-label="অ্যাডমিন মেনু" className="grid flex-1 content-start gap-5 overflow-y-auto px-3 py-3">
        {MENU.map(({ title, links }) => (
          <div key={title}>
            <h2 className="mb-1 px-3 text-sm text-muted-foreground">{title}</h2>
            <ul className="grid gap-0.5">
              {links.map(({ href, label, icon: Icon, count }) => (
                <li key={href}>
                  <Link href={href} onClick={onPick} aria-current={path === href ? "page" : undefined}
                    className="flex h-10 items-center gap-3 rounded-lg px-3 font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-[current]:bg-secondary aria-[current]:font-semibold aria-[current]:text-secondary-foreground">
                    <Icon className="size-5 shrink-0" aria-hidden />{label}
                    {count && !!overview?.[count] && (
                      <span className="ml-auto grid h-5.5 min-w-5.5 place-items-center rounded-full bg-destructive px-1.5 text-xs font-bold text-white tabular-nums dark:text-black">
                        {num(overview[count])}<span className="sr-only">টি অপেক্ষায়</span>
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="flex shrink-0 items-center gap-1 border-t p-3">
        <Link href="/" target="_blank" className="flex h-10 flex-1 items-center gap-2 rounded-lg px-3 font-medium text-muted-foreground hover:bg-muted hover:text-foreground">সাইট দেখুন<ArrowUpRightIcon className="size-4" aria-hidden /></Link>
        <ThemeToggle className="border-0 bg-transparent" />
        {!isDemo && <Button variant="ghost" size="icon" aria-label="বের হন" title="বের হন" className="size-10 text-muted-foreground" onClick={onSignOut}><LogOutIcon className="size-5" aria-hidden /></Button>}
      </div>
    </div>
  );
}
