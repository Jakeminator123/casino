// A day as the studio's pages say it. Pure: no DOM, no network.

/** A day in Swedish, short: "10 nov". */
export function formatDay(value: string | number | null | undefined): string | null {
  if (value === null || value === undefined || value === "") return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("sv-SE", { day: "numeric", month: "short" }).replace(/\.$/, "");
}
