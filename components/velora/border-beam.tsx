/** A light that travels along the border of its nearest positioned ancestor. */
export const BorderBeam = () => (
  <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] border-2 border-transparent [mask-clip:padding-box,border-box] [mask-composite:intersect] [mask-image:linear-gradient(transparent,transparent),linear-gradient(#000,#000)] motion-reduce:hidden">
    <span className="absolute aspect-square w-28 animate-beam bg-linear-to-l from-brand-from via-brand-to to-transparent [offset-path:rect(0_auto_auto_0_round_7rem)]" />
  </span>
);
