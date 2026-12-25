/** Room above and below, because a clipped background would cut the tops and tails of Bangla letters. */
export const GradientText = ({ children }: { children: React.ReactNode }) => (
  <span className="-my-[0.15em] inline-block bg-linear-to-r from-brand-from via-brand-via to-brand-to bg-[length:200%_auto] bg-clip-text py-[0.15em] text-transparent motion-safe:animate-gradient">
    {children}
  </span>
);
