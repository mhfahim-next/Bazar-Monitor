/** Put on a list: the card under the pointer learns where the pointer is. One handler for all cards, because there are more than a hundred. */
export const trackSpotlight = (e: React.MouseEvent<HTMLElement>) => {
  const card = (e.target as Element).closest<HTMLElement>("[data-spotlight]");
  if (!card) return;
  const box = card.getBoundingClientRect();
  card.style.setProperty("--spot-x", `${e.clientX - box.left}px`);
  card.style.setProperty("--spot-y", `${e.clientY - box.top}px`);
};

/** A soft glow that follows the pointer. The card itself needs `group relative isolate overflow-hidden` and `data-spotlight`. */
export const SpotlightGlow = () => (
  <span aria-hidden className="pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
    style={{ background: "radial-gradient(16rem circle at var(--spot-x, 50%) var(--spot-y, 50%), color-mix(in oklab, var(--primary) 12%, transparent), transparent 70%)" }} />
);
