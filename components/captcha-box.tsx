/** Cloudflare fills this only when it wants the person to tick a box. */
export function CaptchaBox({ box, asked }: { box: React.Ref<HTMLDivElement>; asked: boolean }) {
  return (
    <div>
      {asked && <p className="mb-2 font-semibold" role="status">নিচের ঘরে টিক দিন, তারপর নিজেই জমা হবে। একবারই লাগবে।</p>}
      <div ref={box} />
    </div>
  );
}

export function ErrorNote({ children }: { children: string }) {
  return children ? <p className="rounded-xl bg-rise-soft px-4 py-3 text-left font-medium text-rise" role="alert">{children}</p> : null;
}
