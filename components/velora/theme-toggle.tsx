"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { useEffect } from "react";
import { THEME_KEY } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** The browser's own bar takes the page's colour. */
const paintBar = () => {
  const color = getComputedStyle(document.documentElement).getPropertyValue("--background").trim();
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => { m.content = color; });
};

/** The new theme opens as a circle from the button, where the browser can do that. */
export function ThemeToggle({ className }: { className?: string }) {
  useEffect(paintBar, []);
  const toggle = () => {
    const dark = document.documentElement.classList.toggle("dark");
    try { localStorage.setItem(THEME_KEY, dark ? "dark" : "light"); } catch { /* storage switched off */ }
    paintBar();
  };
  const onClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return toggle();
    const box = e.currentTarget.getBoundingClientRect();
    const x = box.left + box.width / 2, y = box.top + box.height / 2;
    const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    try {
      await document.startViewTransition(toggle).ready;
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
        { duration: 420, easing: "ease-in-out", pseudoElement: "::view-transition-new(root)" });
    } catch { /* skipped, e.g. pressed twice: the theme has changed all the same */ }
  };
  return (
    <button type="button" onClick={onClick} aria-label="লাইট বা ডার্ক মোড বদলান" title="লাইট বা ডার্ক মোড"
      className={cn("grid size-10 shrink-0 place-items-center rounded-full border bg-card/70 text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50", className)}>
      <MoonIcon className="size-5 dark:hidden" aria-hidden /><SunIcon className="hidden size-5 dark:block" aria-hidden />
    </button>
  );
}
