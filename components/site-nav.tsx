"use client";

import { ListChecksIcon, ListIcon, PlusIcon, UserRoundIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "বাজারদর", icon: ListIcon },
  { href: "/list", label: "ফর্দ", icon: ListChecksIcon },
  { href: "/add", label: "দাম দিন", icon: PlusIcon },
  { href: "/my", label: "আমার দাম", icon: UserRoundIcon },
];

export function TopNav() {
  const path = usePathname();
  return (
    <nav aria-label="প্রধান মেনু" className="hidden items-center gap-1 sm:flex">
      {LINKS.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
          className={cn(buttonVariants({ variant: href === "/add" ? "default" : "ghost" }), href === "/add" ? "order-last ml-2" : "aria-[current]:text-primary")}>
          {href === "/add" && <Icon aria-hidden />}{label}
        </Link>
      ))}
    </nav>
  );
}

/** App-style bar on phones, within reach of the thumb. */
export function BottomNav() {
  const path = usePathname();
  return (
    <nav aria-label="প্রধান মেনু" className="fixed inset-x-0 bottom-0 z-40 border-t bg-card pb-[env(safe-area-inset-bottom)] sm:hidden">
      <div className="grid h-17 grid-cols-4">
        {LINKS.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
            className="flex flex-col items-center justify-center gap-0.5 text-sm font-medium text-muted-foreground aria-[current]:text-primary">
            <span className={cn("grid place-items-center", href === "/add" ? "h-8 w-14 rounded-full bg-primary text-primary-foreground" : "h-8")}>
              <Icon className="size-6" aria-hidden />
            </span>
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
