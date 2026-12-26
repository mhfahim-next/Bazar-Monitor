import { ArrowUpRightIcon } from "lucide-react";
import Image from "next/image";
import { GOV_PAGE, showsOfficial } from "@/lib/gov";
import { InstallApp } from "./install-app";
import { Source } from "./source-dot";
import { QuickLink } from "@/components/quick-link";

const GROUPS = [
  { title: "দাম", links: [["/", "আজকের বাজারদর"], ["/cost", "মাসের বাজার খরচ"], ["/list", "বাজারের ফর্দ"], ["/add", "দাম দিন"], ["/my", "আমার দেওয়া দাম"]] },
  { title: "সাইট", links: [["/about", "আমাদের সম্পর্কে"], ["/contact", "যোগাযোগ"], ["/contact", "ভুল দাম জানান"]] },
];

export function SiteFooter() {
  return (
    // On a phone there is room at the bottom for the fixed menu.
    <footer className="border-t bg-card pb-24 sm:pb-0">
      <div className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-x-6 gap-y-9 px-4 py-10 lg:grid-cols-[1.5fr_1fr_1fr_1.5fr] lg:gap-x-10 lg:py-12">
        <div className="col-span-2 grid content-start gap-4 lg:col-span-1">
          <QuickLink href="/" className="justify-self-start"><Image src="/logo.svg" alt="বাজার মনিটর" width={219} height={38} unoptimized className="h-9.5 w-auto dark:hidden" /><Image src="/logo-dark.svg" alt="বাজার মনিটর" width={219} height={38} unoptimized className="hidden h-9.5 w-auto dark:block" /></QuickLink>
          <p className="max-w-[36ch] text-muted-foreground">৬৪ জেলার বাজারে কোন জিনিসের কত দাম, ক্রেতারাই জানান ক্রেতাদের।</p>
          <InstallApp />
        </div>
        {GROUPS.map(({ title, links }) => (
          <nav key={title} aria-label={title}>
            <h2 className="mb-2 font-semibold">{title}</h2>
            <ul>
              {links.map(([href, label]) => (
                <li key={label}><QuickLink href={href} className="inline-block py-1.5 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">{label}</QuickLink></li>
              ))}
            </ul>
          </nav>
        ))}
        <div className="col-span-2 lg:col-span-1">
          <h2 className="mb-2 font-semibold">দাম কোথা থেকে আসে</h2>
          <div className="grid gap-2 text-muted-foreground sm:max-lg:grid-cols-2">
            <Source><span>ক্রেতাদের দাম: যারা কিনেছেন তাদের জানানো, নির্ধারিত দর নয়</span></Source>
            {showsOfficial && (
              <Source official>
                <span>সরকারি দাম: <a href={GOV_PAGE} target="_blank" rel="noreferrer" className="text-foreground underline underline-offset-4">কৃষি বিপণন অধিদপ্তর<ArrowUpRightIcon className="mb-0.5 ml-0.5 inline size-4" aria-hidden /></a></span>
              </Source>
            )}
          </div>
        </div>
      </div>
      <div className="border-t">
        <p className="mx-auto flex w-full max-w-6xl flex-wrap justify-between gap-x-6 gap-y-1 px-4 py-4 text-sm text-muted-foreground">
          <span>© বাজার মনিটর</span><span>কেনার আগে দোকানে দামটা মিলিয়ে নিন।</span>
        </p>
      </div>
    </footer>
  );
}
