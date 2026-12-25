import type { Metadata, Viewport } from "next";
import { Anek_Bangla } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { SiteFooter } from "@/components/site-footer";
import { Backdrop } from "@/components/velora/backdrop";
import { ThemeToggle } from "@/components/velora/theme-toggle";
import { BottomNav, TopNav } from "@/components/site-nav";
import { isDemo } from "@/lib/config";
import { THEME_SCRIPT } from "@/lib/theme";
import icon from "./icon.svg";
import "./globals.css";

const anek = Anek_Bangla({ subsets: ["bengali", "latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: { default: "বাজার মনিটর: আপনার জেলার আজকের বাজারদর", template: "%s | বাজার মনিটর" },
  description: "সবজি, মাছ, মাংস, ডিম, দুধের দাম কোন জেলায় কত। দাম দেন সাধারণ ক্রেতারাই।",
  appleWebApp: { title: "বাজার মনিটর" },
};
export const viewport: Viewport = { themeColor: "#ffffff", colorScheme: "light dark", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The script in the head adds "dark" before React runs.
    <html lang="bn" className={anek.variable} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /></head>
      <body className="relative isolate flex min-h-dvh flex-col">
        <Backdrop className="bottom-auto -z-10 h-[38rem] [mask-image:linear-gradient(to_bottom,black_35%,transparent)]" />
        <header className="sticky top-0 z-40 border-b border-foreground/5 bg-background/65 backdrop-blur-xl">
          <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4">
            <Link href="/" className="flex items-center gap-2.5 text-lg font-bold">
              <Image src={icon} alt="" width={32} height={32} unoptimized />বাজার মনিটর
            </Link>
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
      </body>
    </html>
  );
}
