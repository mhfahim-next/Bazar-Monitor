import { MailIcon, PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { Panel } from "@/components/panel";
import { Source } from "@/components/source-dot";
import { buttonVariants } from "@/components/ui/button";
import { GOV_PAGE } from "@/lib/gov";

export const metadata: Metadata = { title: "আমাদের সম্পর্কে", description: "বাজার মনিটর কী, দাম কোথা থেকে আসে, আর কীভাবে হিসাব হয়।", alternates: { canonical: "/about" } };

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="আমাদের সম্পর্কে">
        বাজার মনিটরে দেখা যায় ৬৪ জেলার কোথায় কোন পণ্যের দাম কত। দাম দেন সাধারণ ক্রেতারাই, যাতে বাজারে যাওয়ার আগেই সবাই দরটা জেনে নিতে পারেন।
      </PageHeader>
      <div className="grid gap-5">
        <Panel title="দাম কোথা থেকে আসে">
          <dl className="grid gap-5 sm:grid-cols-2 sm:gap-8">
            <div>
              <dt className="mb-1 font-semibold"><Source>ক্রেতাদের দাম</Source></dt>
              <dd className="text-muted-foreground">যারা বাজার থেকে কিনেছেন, তারা কত দিয়ে কিনলেন সেটা লিখে দেন। দেখানো হয় গত ৭ দিনের মাঝামাঝি দাম, তাই এক-দুজনের ভুলে দর বদলে যায় না।</dd>
            </div>
            <div>
              <dt className="mb-1 font-semibold"><Source official>সরকারি দাম</Source></dt>
              <dd className="text-muted-foreground">
                কৃষি বিপণন অধিদপ্তরের প্রকাশ করা খুচরা দাম। ক্রেতাদের দামের সঙ্গে মেশানো হয় না। স্পষ্ট লেখার ভুল (যেমন একটা শূন্য বেশি) যাচাই করে বাদ দেওয়া বা ঠিক করা হয়, ঠিক করা দামের পাশে “সংশোধিত” লেখা থাকে।{" "}
                <a href={GOV_PAGE} target="_blank" rel="noreferrer" className="font-medium text-foreground underline underline-offset-4">সরকারি পাতা</a>
              </dd>
            </div>
          </dl>
        </Panel>
        <Panel title="ভুল দাম ঠেকানো হয় যেভাবে">
          <ul className="grid list-disc gap-2 pl-5 text-muted-foreground marker:text-border">
            <li>কোনো পণ্যের জন্য অস্বাভাবিক কম বা বেশি দাম জমা নেওয়া হয় না।</li>
            <li>তিনজন আলাদা মানুষ “ভুল দাম” জানালে সেই দাম হিসাব থেকে বাদ যায়।</li>
            <li>একজন এক পণ্যের এক দিনের দাম সর্বোচ্চ তিনবার দিতে পারেন।</li>
          </ul>
        </Panel>
        <Panel title="আপনার তথ্য">
          <div className="grid gap-3 text-muted-foreground"><p>দাম দিতে নাম, ফোন নম্বর বা অ্যাকাউন্ট লাগে না। দাম, জেলা, তারিখ আর বাজারের নাম সবাই দেখতে পান, কিন্তু কে দিয়েছেন তা দেখানো হয় না। পছন্দের পণ্য আর ফর্দ শুধু আপনার ডিভাইসেই থাকে।</p>
            <p>সাইট কেমন চলছে বুঝতে আর বানানো দাম ধরতে আমরা কিছু তথ্য রাখি: কোন পাতা দেখা হলো, কোন সাইট থেকে এসেছেন, কী ধরনের ডিভাইস, আর ইন্টারনেট সংযোগ থেকে আন্দাজ করা এলাকা (শহর পর্যন্ত)। একই ব্রাউজারকে দুবার না গুনতে একটা কুকি থাকে। আপনার IP ঠিকানা আমরা জমা রাখি না। দাম দিলে শুধু তার একটা সাংকেতিক চিহ্ন থাকে, যা দেখে ঠিকানাটা জানা যায় না।</p></div>
        </Panel>
        <p className="text-muted-foreground">এখানকার দাম ধারণা পাওয়ার জন্য, নির্ধারিত দর নয়। দোকান আর মান ভেদে দাম কমবেশি হতে পারে।</p>
        <div className="flex flex-wrap gap-2">
          <Link href="/add" className={buttonVariants()}><PlusIcon aria-hidden />দাম দিন</Link>
          <Link href="/contact" className={buttonVariants({ variant: "outline", className: "bg-card" })}><MailIcon aria-hidden />যোগাযোগ করুন</Link>
        </div>
      </div>
    </div>
  );
}
