import Image from "next/image";
import { Suspense } from "react";
import icon from "@/app/icon.svg";
import { SiteFooter } from "@/components/site-footer";
import { BottomNav, TopNav } from "@/components/site-nav";
import { Backdrop } from "@/components/velora/backdrop";
import { ThemeToggle } from "@/components/velora/theme-toggle";
import { isDemo } from "@/lib/config";
import { QuickLink } from "@/components/quick-link";

/** What surrounds every public page. The admin pages have their own frame. */
export function SiteFrame({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Backdrop className="bottom-auto -z-10 h-[38rem] [mask-image:linear-gradient(to_bottom,black_35%,transparent)]" />
      <header className="sticky top-0 z-40 border-b border-foreground/5 bg-background/65 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4">
          <QuickLink href="/" className="flex items-center gap-2.5 text-lg font-bold">
            <Image src={icon} alt="" width={32} height={32} unoptimized />বাজার মনিটর
          </QuickLink>
          <div className="flex items-center gap-2"><Suspense><TopNav /></Suspense><ThemeToggle /></div>
        </div>
      </header>
      {isDemo && (
        <p className="border-b border-[#f0dfa0] bg-[#fff8e0] dark:border-[#4a3d12] dark:bg-[#2a230a] px-4 py-2 text-center text-sm">
          এখন নমুনা দাম দেখানো হচ্ছে, আসল বাজারদর নয়। Supabase যুক্ত করলে আসল দাম আসবে।
        </p>
      )}
      {/* Pictures may stick out at the sides. They are cut off here and not on the body, where a phone would widen the page instead. */}
      <div className="flex-1 overflow-x-clip">
        <main className="mx-auto w-full max-w-6xl px-4 pt-7 pb-16 sm:pt-12 sm:pb-24">{children}</main>
      </div>
      <SiteFooter />
      <Suspense><BottomNav /></Suspense>
    </>
  );
}
