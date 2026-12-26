/**
 * Whether the main site is closed, as the admin last set it. `read` asks the database, and answers null when it was never set there:
 * then `fallback` counts. The answer is kept for a few seconds, so that pages do not wait for the database each time.
 */
export function siteGate(read: () => Promise<boolean | null>, fallback: boolean, keep = 10_000, now = Date.now) {
  let known: { closed: boolean; at: number } | undefined;
  let asking: Promise<boolean> | undefined;

  const ask = async () => {
    // When the database cannot be asked, the site stays as it was.
    let closed = known?.closed ?? fallback;
    try { closed = (await read()) ?? fallback; } catch (e) { console.error("Whether the site is open could not be read:", (e as Error).message); }
    known = { closed, at: now() };
    return closed;
  };

  /** `later` keeps the server awake for work that nobody waits for. */
  return (later: (work: Promise<unknown>) => void): boolean | Promise<boolean> => {
    if (known && now() - known.at < keep) return known.closed;
    asking ??= ask().finally(() => { asking = undefined; });
    // An open site never waits: it is shown at once, and the answer counts from the next page on.
    if (known && !known.closed) { later(asking); return false; }
    return asking;
  };
}
