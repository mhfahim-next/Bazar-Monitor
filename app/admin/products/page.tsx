import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminHeader, Waiting } from "@/components/admin/parts";
import { Products } from "@/components/admin/products";
import { listProducts } from "@/lib/db";

export const metadata: Metadata = { title: "পণ্য" };
// Shown only after signing in, so Next.js cannot check it for instant navigation.
export const instant = false;

export default function Page({ searchParams }: PageProps<"/admin/products">) {
  return (
    <>
      <AdminHeader title="পণ্য" />
      <Suspense fallback={<Waiting />}><Content searchParams={searchParams} /></Suspense>
    </>
  );
}

async function Content({ searchParams }: Pick<PageProps<"/admin/products">, "searchParams">) {
  await connection();
  const [listed, { name }] = await Promise.all([listProducts(), searchParams]);
  const suggestion = typeof name === "string" ? name.slice(0, 40) : "";
  return <Products key={suggestion} listed={listed} suggestion={suggestion} />;
}
