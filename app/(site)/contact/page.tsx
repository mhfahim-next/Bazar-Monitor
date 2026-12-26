import type { Metadata } from "next";
import { ContactForm } from "@/components/contact-form";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "যোগাযোগ", description: "ভুল দাম, পরামর্শ বা অন্য যেকোনো কথা বাজার মনিটরকে জানান।", alternates: { canonical: "/contact" } };

export default function Page() {
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="যোগাযোগ">ভুল কিছু চোখে পড়লে বা কোনো পরামর্শ থাকলে লিখুন।</PageHeader>
      <div className="rounded-2xl bg-card p-5 shadow-xs border sm:p-7"><ContactForm /></div>
    </div>
  );
}
