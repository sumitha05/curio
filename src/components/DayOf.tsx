"use client";

import { dayLabel, timeLabel } from "@/lib/dates";
import { useInBrowser } from "@/lib/use-in-browser";

/** When something was, in the reader's own days: "Today", or with `time` the time when it was today. `inline` is for the middle of a sentence. */
export function DayOf({ at, time, inline }: { at: string; time?: boolean; inline?: boolean }) {
  if (!useInBrowser()) return null;
  const day = dayLabel(at);
  if (time && day === "Today") return timeLabel(at);
  return inline ? day.replace(/^(Today|Yesterday)$/, (word) => word.toLowerCase()) : day;
}
