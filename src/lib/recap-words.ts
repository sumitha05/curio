// Names and dates for recaps, for the browser too. The app has the same in mobile/src/lib/recap.ts.

export const isYear = (period: string) => period.length === 4;
const first = (period: string) => new Date(Number(period.slice(0, 4)), isYear(period) ? 0 : Number(period.slice(5)) - 1, 1);
export const monthName = (period: string) => first(period).toLocaleDateString("en", { month: "long" });
/** "2026" or "December 2026". */
export const periodName = (period: string) => (isYear(period) ? period : `${monthName(period)} ${period.slice(0, 4)}`);
/** Empty places before the first day of a month in a calendar that starts on Monday. */
export const daysBefore = (period: string) => (first(period).getDay() + 6) % 7;
export const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

/** The name of the period before this one, such as "November" or "2025". */
export function previousName(period: string) {
  const at = first(period);
  return isYear(period) ? String(at.getFullYear() - 1) : new Date(at.getFullYear(), at.getMonth() - 1, 1).toLocaleDateString("en", { month: "long" });
}

/** A recap is news for two weeks after its month, or for January after its year. */
export function isNews(period: string, now = new Date()) {
  const over = isYear(period) ? new Date(Number(period) + 1, 0, 1) : new Date(Number(period.slice(0, 4)), Number(period.slice(5)), 1);
  const days = (now.getTime() - over.getTime()) / 86_400_000;
  return days >= 0 && days < (isYear(period) ? 31 : 14);
}

/** The cookie with the recaps that were opened or hidden, so the Brain page doesn't show them as news again. */
export const SEEN = "recaps-seen";
export const seenIn = (cookie = "") => cookie.split(".").filter(Boolean);
/** The recaps that were opened in this browser. */
export const seenHere = () => seenIn(document.cookie.match(/(?:^|; )recaps-seen=([^;]*)/)?.[1]);
export function markSeen(period: string) {
  const seen = seenHere();
  document.cookie = `${SEEN}=${[period, ...seen.filter((one) => one !== period)].slice(0, 12).join(".")}; path=/; max-age=31536000; samesite=lax`;
}
