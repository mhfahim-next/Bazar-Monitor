import Image from "next/image";
import { cn } from "@/lib/utils";

/** The product's picture, its size in pixels, its tilt in degrees, and where it lies. */
type Item = [id: string, size: number, tilt: number, place: string];

/** Around the price cards, half hidden behind them. Only where the cards stand beside the text. */
const AROUND_CARDS: Item[] = [
  ["fulkopi", 144, -14, "-top-24 -left-8"], ["tomato", 116, 10, "-top-19 left-[23%]"], ["begun", 154, 26, "-top-24 left-[46%]"],
  ["gajor", 134, -22, "-top-23 right-[4%]"], ["kola", 146, 18, "top-[12%] -right-20"], ["kacha-morich", 110, -24, "top-[52%] -right-16"],
  ["am", 134, 12, "-right-14 -bottom-15"], ["peyaj", 116, -8, "-bottom-20 right-[15%]"], ["shosha", 130, 24, "-bottom-20 left-[41%]"],
  ["lebu", 100, -12, "-bottom-15 left-[20%]"], ["mishti-kumra", 142, 6, "-bottom-20 -left-12"],
];
const BESIDE_TEXT: Item[] = [["lal-shak", 88, -18, "-top-12 left-[43%]"], ["alu", 80, 16, "-bottom-9 -left-14"], ["ada", 78, 8, "-bottom-12 left-[36%]"]];
/** When there are no price cards the text is in the middle, with a heap on each side, below the wide heading. */
const BOTH_SIDES: Item[] = [
  ["fulkopi", 128, -14, "top-[46%] -left-8"], ["kacha-morich", 92, -24, "top-[42%] left-28"], ["mishti-kumra", 132, 6, "-bottom-12 left-14"], ["lebu", 80, -12, "-bottom-8 -left-6"],
  ["begun", 132, 26, "top-[42%] -right-6"], ["tomato", 100, 10, "top-[46%] right-32"], ["kola", 126, 18, "-right-8 -bottom-12"], ["peyaj", 92, -8, "right-28 -bottom-12"],
];
/** A tablet has room to the right of the text. */
const TABLET: Item[] = [["begun", 128, 26, "-top-4 right-0"], ["tomato", 96, 10, "top-14 right-36"], ["fulkopi", 116, -10, "top-32 -right-6"], ["gajor", 104, -22, "top-56 right-20"], ["lebu", 78, 12, "top-72 -right-2"]];
/** A narrow screen has room only at the ends of the heading's short lines, and under the cards. */
const PHONE_TOP: Item[] = [["tomato", 74, 12, "top-10 -right-3"], ["begun", 76, 24, "top-32 -right-5"]];
const PHONE_BOTTOM: Item[] = [["am", 74, -10, "-bottom-11 -left-6"], ["gajor", 62, 20, "-bottom-10 left-[21%]"], ["peyaj", 64, 0, "-bottom-12 left-[44%]"],
  ["lebu", 56, 12, "-bottom-9 left-[66%]"], ["kola", 78, -14, "-right-6 -bottom-11"]];

const SETS = { cards: AROUND_CARDS, text: BESIDE_TEXT, tablet: TABLET, sides: BOTH_SIDES, phoneTop: PHONE_TOP, phoneBottom: PHONE_BOTTOM };

/** Fresh vegetables and fruit lying behind the content. The box around it has to be `relative isolate`. */
export const Produce = ({ set, className }: { set: keyof typeof SETS; className?: string }) => (
  <div aria-hidden className={cn("pointer-events-none absolute inset-0 -z-10 select-none", className)}>
    {SETS[set].map(([id, size, tilt, place], i) => (
      <span key={id} className={cn("absolute", place)} style={{ rotate: `${tilt}deg` }}>
        <Image src={`/products/${id}.svg`} alt="" width={size} height={size} unoptimized
          className="object-contain drop-shadow-[0_12px_10px_rgb(20_60_40/0.2)] motion-safe:animate-bob dark:drop-shadow-[0_12px_10px_rgb(0_0_0/0.5)]"
          style={{ width: size, height: size, animationDelay: `${-1.3 * i}s`, animationDuration: `${6 + (i % 4)}s` }} />
      </span>
    ))}
  </div>
);
