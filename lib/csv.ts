// The backup opens in Excel, where a cell that starts like this would run as a formula. An apostrophe in front makes it plain text.
const FORMULA = /^[=+\-@\t\r]/;

const cell = (v: unknown) => {
  if (v === null || v === undefined) return "";
  if (typeof v === "object") v = JSON.stringify(v);
  const s = typeof v === "string" && FORMULA.test(v) ? `'${v}` : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};

/** One line for each row, with the names of the columns on the first. */
export function toCsv(rows: Record<string, unknown>[]) {
  const columns = [...new Set(rows.flatMap(Object.keys))];
  return [columns, ...rows.map((r) => columns.map((c) => r[c]))].map((line) => line.map(cell).join(",")).join("\r\n") + "\r\n";
}
