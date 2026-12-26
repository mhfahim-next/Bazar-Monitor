import type { Metadata, Viewport } from "next";
import { Anek_Bangla } from "next/font/google";
import { SITE_URL } from "@/lib/hosts";
import { THEME_SCRIPT } from "@/lib/theme";
import "./globals.css";

const anek = Anek_Bangla({ subsets: ["bengali", "latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "বাজার মনিটর: আপনার জেলার আজকের বাজারদর", template: "%s | বাজার মনিটর" },
  description: "সবজি, মাছ, মাংস, ডিম, দুধের দাম কোন জেলায় কত। দাম দেন সাধারণ ক্রেতারাই।",
  // From Google Search Console, when the site is added there by an HTML tag.
  verification: { google: process.env.GOOGLE_VERIFICATION || undefined },
  appleWebApp: { title: "বাজার মনিটর" },
};
export const viewport: Viewport = { themeColor: "#ffffff", colorScheme: "light dark", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The script in the head adds "dark" before React runs.
    <html lang="bn" className={anek.variable} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} /></head>
      <body className="relative isolate flex min-h-dvh flex-col">
        {children}
      </body>
    </html>
  );
}
