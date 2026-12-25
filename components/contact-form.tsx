"use client";

import { CircleCheckIcon } from "lucide-react";
import { useId, useState } from "react";
import { sendMessageAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useLeave } from "@/lib/use-leave";
import { useSubmit } from "@/lib/use-submit";
import { CaptchaBox, ErrorNote } from "./captcha-box";

const Optional = () => <span className="text-sm font-normal text-muted-foreground">(না দিলেও চলবে)</span>;

export function ContactForm() {
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [sent, setSent] = useState(false);
  // A page that was left stays in the document, so fixed ids could name a field of that one.
  const id = useId();
  useLeave(() => setSent(false));
  const { box, error, setError, asked, pending, run } = useSubmit();
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim().length < 10) return setError("কী বলতে চান আরেকটু খুলে লিখুন।");
    run(() => sendMessageAction({ message, name, contact }), () => { setSent(true); setMessage(""); });
  };
  if (sent) {
    return (
      <div className="grid justify-items-start gap-3" role="status">
        <p className="flex items-center gap-2 text-lg font-semibold"><CircleCheckIcon className="size-6 text-primary" aria-hidden />বার্তা পাঠানো হয়েছে</p>
        <p className="text-muted-foreground">{contact.trim() ? "ধন্যবাদ। দরকার হলে আপনার দেওয়া ঠিকানায় উত্তর দেওয়া হবে।" : "ধন্যবাদ। আপনার কথা পড়ে দেখা হবে।"}</p>
        <Button type="button" variant="outline" onClick={() => setSent(false)}>আরেকটা পাঠান</Button>
      </div>
    );
  }
  const label = "mb-2 block font-semibold";
  return (
    <form onSubmit={submit} noValidate className="grid gap-5">
      <div>
        <label htmlFor={`${id}message`} className={label}>আপনার কথা</label>
        <Textarea id={`${id}message`} required maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)}
          placeholder="ভুল দাম, নতুন কিছু চাওয়া, বা অন্য যেকোনো কথা" className="min-h-36 rounded-xl px-3.5 py-3 md:text-base" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
        <div>
          <label htmlFor={`${id}name`} className={label}>নাম <Optional /></label>
          <Input id={`${id}name`} autoComplete="name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label htmlFor={`${id}contact`} className={label}>ফোন বা ইমেইল <Optional /></label>
          <Input id={`${id}contact`} autoComplete="email" maxLength={120} value={contact} onChange={(e) => setContact(e.target.value)} />
        </div>
      </div>
      <CaptchaBox box={box} asked={asked} />
      <ErrorNote>{error}</ErrorNote>
      <div>
        <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={pending}>{asked ? "টিকের অপেক্ষায়…" : pending ? "পাঠানো হচ্ছে…" : "বার্তা পাঠান"}</Button>
        <p className="mt-3 text-[15px] text-muted-foreground">উত্তর চাইলে ফোন বা ইমেইল দিন। এগুলো শুধু সাইটের অ্যাডমিন দেখতে পান, সাইটে দেখানো হয় না।</p>
      </div>
    </form>
  );
}
