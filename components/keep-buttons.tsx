"use client";

import { ListChecksIcon, StarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBasket, useFavourites } from "@/lib/stored";

/** Favourite and shopping-list buttons for one product. */
export function KeepButtons({ id, unit }: { id: string; unit: string }) {
  const [favourites, setFavourites] = useFavourites();
  const [basket, setBasket] = useBasket();
  const loved = !!favourites?.includes(id);
  const listed = !!basket?.some((b) => b.id === id);
  return (
    <>
      <Button type="button" variant="outline" className="bg-card" aria-pressed={loved}
        onClick={() => setFavourites((old) => loved ? old.filter((x) => x !== id) : [...old, id])}>
        <StarIcon className={loved ? "fill-[#e0a100] text-[#e0a100]" : ""} aria-hidden />{loved ? "পছন্দে আছে" : "পছন্দে রাখুন"}
      </Button>
      <Button type="button" variant="outline" className="bg-card" aria-pressed={listed}
        onClick={() => setBasket((old) => listed ? old.filter((b) => b.id !== id) : [...old, { id, unit, qty: 1 }])}>
        <ListChecksIcon className={listed ? "text-primary" : ""} aria-hidden />{listed ? "ফর্দে আছে" : "ফর্দে রাখুন"}
      </Button>
    </>
  );
}
