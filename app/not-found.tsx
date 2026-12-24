import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="grid justify-items-start gap-4 py-10">
      <h1 className="text-3xl font-bold">পেজটা পাওয়া গেল না</h1>
      <Link href="/" className={buttonVariants()}>দামের তালিকায় ফিরে যান</Link>
    </div>
  );
}
