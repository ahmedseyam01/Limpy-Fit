/**
 * Today's date as YYYY-MM-DD in the user's local time zone.
 * (toISOString() is UTC, which in Egypt still gives yesterday's date until 2-3 AM.)
 */
export function todayIso(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
