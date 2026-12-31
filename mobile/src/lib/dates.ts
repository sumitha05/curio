// When something was written, in the words of whoever reads it. The website and the app each have a copy.

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

export function dayLabel(iso: string, now = new Date()) {
  const at = new Date(iso);
  if (sameDay(at, now)) return "Today";
  if (sameDay(at, new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))) return "Yesterday";
  return at.toLocaleDateString(undefined, { day: "numeric", month: "long", ...(at.getFullYear() !== now.getFullYear() && { year: "numeric" }) });
}

export const timeLabel = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

/** Splits a timeline into its days, in the order it is in. */
export function byDay<T extends { at: string }>(entries: T[], now = new Date()) {
  const days: { day: string; entries: T[] }[] = [];
  for (const entry of entries) {
    const day = dayLabel(entry.at, now);
    if (days.at(-1)?.day === day) days.at(-1)!.entries.push(entry);
    else days.push({ day, entries: [entry] });
  }
  return days;
}
