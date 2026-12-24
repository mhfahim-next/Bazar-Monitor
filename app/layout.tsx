import type { Metadata, Viewport } from "next";
import { Anek_Bangla } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { InstallApp } from "@/components/install-app";
import { BottomNav, TopNav } from "@/components/site-nav";
import { isDemo } from "@/lib/config";
import icon from "./icon.svg";
import "./globals.css";

const anek = Anek_Bangla({ subsets: ["bengali", "latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: { default: "বাজার মনিটর: আপনার জেলার আজকের বাজারদর", template: "%s | বাজার মনিটর" },
  description: "সবজি, মাছ, মাংস, ডিম, দুধের দাম কোন জেলায় কত। দাম দেন সাধারণ ক্রেতারাই।",
  appleWebApp: { title: "বাজার মনিটর" },
};
export const viewport: Viewport = { themeColor: "#ffffff", colorScheme: "light", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="bn" className={anek.variable}>
      <body className="flex min-h-dvh flex-col">
        <header className="sticky top-0 z-40 border-b bg-card">
          <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4">
            <Link href="/" className="flex items-center gap-2.5 text-xl font-bold">
              <Image src={icon} alt="" width={34} height={34} unoptimized />বাজার মনিটর
            </Link>
            <Suspense><TopNav /></Suspense>
          </div>
        </header>
        {isDemo && (
          <p className="bg-[#fff2c4] px-4 py-2 text-center text-[15px]">
            এখন নমুনা দাম দেখানো হচ্ছে, আসল বাজারদর নয়। Supabase যুক্ত করলে আসল দাম আসবে।
          </p>
        )}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-12">{children}</main>
        <footer className="border-t px-4 pt-5 pb-28 text-center text-[15px] text-muted-foreground sm:pb-5">
          <InstallApp />
          দামগুলো ক্রেতাদের দেওয়া। সরকারি বা নির্ধারিত দর নয়।
        </footer>
        <Suspense><BottomNav /></Suspense>
      </body>
    </html>
  );
}
