/** The lengths of price history there are. The admin picks which of them the site offers. The database knows the same list. */
export const RANGES = [[30, "৩০ দিন"], [90, "৩ মাস"], [365, "১ বছর"], [730, "২ বছর"], [1095, "৩ বছর"]] as const;
export const ALL_RANGES: number[] = RANGES.map(([days]) => days);
