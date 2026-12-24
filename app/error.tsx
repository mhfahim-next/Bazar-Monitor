"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage() {
  return (
    <div className="grid justify-items-start gap-3 py-10">
      <h1 className="text-3xl font-bold">পেজটা দেখানো যায়নি</h1>
      <p className="text-muted-foreground">একটু পরে আবার চেষ্টা করুন। বারবার হলে ইন্টারনেট সংযোগ দেখুন।</p>
      <Button onClick={() => location.reload()}>আবার চেষ্টা করুন</Button>
    </div>
  );
}
