"use client";

import { InfoIcon, ListChecksIcon, MailIcon, PlusIcon, StoreIcon, UserRoundIcon, WalletIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { num } from "@/lib/format";
import { useBasket } from "@/lib/stored";
import { cn } from "@/lib/utils";
import { QuickLink } from "@/components/quick-link";

const LINKS = [
  { href: "/", label: "বাজারদর", icon: StoreIcon },
  { href: "/list", label: "ফর্দ", icon: ListChecksIcon },
  { href: "/add", label: "দাম দিন", icon: PlusIcon },
  { href: "/my", label: "আমার দাম", icon: UserRoundIcon },
];
// On smaller screens these are only in the footer.
const MORE = [
  { href: "/cost", label: "মাসের খরচ", icon: WalletIcon },
  { href: "/about", label: "আমাদের সম্পর্কে", icon: InfoIcon },
  { href: "/contact", label: "যোগাযোগ", icon: MailIcon },
];

/** How many goods are on the shopping list, like the number on a shop's cart. */
function ListCount({ className }: { className?: string }) {
  const [items] = useBasket();
  if (!items?.length) return null;
  return (
    // The key restarts the little jump every time the number changes.
    <span key={items.length} className={cn("grid h-5 min-w-5 animate-in zoom-in-50 place-items-center rounded-full bg-chart-1 px-1 text-xs leading-none font-bold text-white tabular-nums", className)}>
      {num(items.length)}<span className="sr-only">টি পণ্য আছে</span>
    </span>
  );
}

export function TopNav() {
  const path = usePathname();
  return (
    <nav aria-label="প্রধান মেনু" className="hidden items-center gap-1 sm:flex">
      {[...LINKS, ...MORE].map(({ href, label, icon: Icon }) => (
        <QuickLink key={href} href={href} eager={LINKS.some((l) => l.href === href)} aria-current={path === href ? "page" : undefined}
          className={cn(buttonVariants({ size: "sm", variant: href === "/add" ? "default" : "ghost" }), href === "/add" ? "order-last ml-2" : "text-muted-foreground aria-[current]:bg-muted aria-[current]:text-foreground", MORE.some((m) => m.href === href) && "max-lg:hidden")}>
          <Icon aria-hidden />{label}{href === "/list" && <ListCount className="-mr-1" />}
        </QuickLink>
      ))}
    </nav>
  );
}

/** App-style bar on phones, within reach of the thumb. */
export function BottomNav() {
  const path = usePathname();
  return (
    <nav aria-label="প্রধান মেনু" className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 rounded-3xl border border-foreground/10 bg-background/85 shadow-xl shadow-foreground/10 backdrop-blur-xl sm:hidden">
      <div className="grid h-17 grid-cols-4">
        {LINKS.map(({ href, label, icon: Icon }) => (
          <QuickLink key={href} href={href} eager={LINKS.some((l) => l.href === href)} aria-current={path === href ? "page" : undefined}
            className="flex flex-col items-center justify-center gap-0.5 text-sm font-medium text-muted-foreground aria-[current]:text-primary">
            <span className={cn("relative grid place-items-center", href === "/add" ? "h-8 w-14 rounded-full bg-primary text-primary-foreground" : "h-8")}>
              <Icon className="size-6" aria-hidden />
              {href === "/list" && <ListCount className="absolute -top-1 left-full -ml-2.5 ring-2 ring-background" />}
            </span>
            {label}
          </QuickLink>
        ))}
      </div>
    </nav>
  );
}
