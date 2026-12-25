"use client";

import { useCallback, useEffect, useState } from "react";
import { reportsAction } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { adminSignOut } from "@/lib/admin-session";
import { isDemo } from "@/lib/config";
import type { District, GovStatus, OfficialPrice, Product } from "@/lib/types";
import { SignIn } from "./sign-in";
import { GovCollection } from "./gov-collection";
import { Messages } from "./messages";
import { Official } from "./official";
import { Products } from "./products";
import { Reports } from "./reports";
import { Requests } from "./requests";

const TABS = [["reports", "দাম যাচাই"], ["messages", "বার্তা"], ["requests", "পণ্যের অনুরোধ"], ["products", "পণ্য"], ["official", "সরকারি দাম"]] as const;

export function AdminApp({ products, districts, official, gov, today }: {
  products: Product[]; districts: District[]; official: OfficialPrice[]; gov?: GovStatus; today: string;
}) {
  const [state, setState] = useState<"checking" | "out" | "in">("checking");
  const [tab, setTab] = useState<string>("reports");
  const [wanted, setWanted] = useState("");
  const check = useCallback(async () => {
    const res = await reportsAction("flagged");
    setState(res.signedOut ? "out" : "in");
    return !res.signedOut;
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the state is set after the server has answered
  useEffect(() => { check(); }, [check]);
  const lost = () => setState("out");

  if (state === "checking") return <p className="py-6 text-muted-foreground" role="status">দেখা হচ্ছে…</p>;
  if (state === "out") return <SignIn onDone={check} />;
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ToggleGroup aria-label="কাজ" variant="outline" className="flex-wrap" value={[tab]} onValueChange={(v: string[]) => { if (v[0]) { setWanted(""); setTab(v[0]); } }}>
          {TABS.map(([id, name]) => <ToggleGroupItem key={id} value={id}>{name}</ToggleGroupItem>)}
        </ToggleGroup>
        {!isDemo && <Button variant="ghost" onClick={() => adminSignOut().then(lost)}>বের হন</Button>}
      </div>
      {tab === "reports" && <Reports products={products} districts={districts} today={today} onLost={lost} />}
      {tab === "messages" && <Messages today={today} onLost={lost} />}
      {tab === "requests" && <Requests today={today} onLost={lost} onAdd={(name) => { setWanted(name); setTab("products"); }} />}
      {tab === "products" && <Products listed={products} suggestion={wanted} onLost={lost} />}
      {tab === "official" && (
        <>
          <GovCollection status={gov} />
          <Official products={products} saved={official} today={today} />
        </>
      )}
    </div>
  );
}
