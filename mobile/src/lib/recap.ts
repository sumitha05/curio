import { useFocusEffect } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useCallback, useState } from "react";
import { type CoverChoice, type ConceptStatus, useApi } from "./api";

/** A month ("2026-12") or a year ("2026") that is over. */
export type RecapInfo = { period: string; topics: number; notes: number };
export type RecapTopic = { id: string; title: string; status: ConceptStatus; isMaster: boolean } & CoverChoice;
export type Recap = RecapInfo & {
  connections: number;
  before: number | null; // new topics in the period before it, if there were any
  parts: number[]; // how much was added each day of the month, or each month of the year
  days: number; // on how many days something was added
  run: number; // the most days in a row
  tags: { tag: string; count: number; topic: RecapTopic }[]; // each with one of its topics
  shown: RecapTopic[]; // new topics to show as pictures
  photos: string[]; // from notes
  star: (RecapTopic & { notes: number; links: number }) | null;
  likes: number;
  followers: number;
};

export const ZONE = encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone ?? "UTC");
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
function isNews(period: string, now = new Date()) {
  const over = isYear(period) ? new Date(Number(period) + 1, 0, 1) : new Date(Number(period.slice(0, 4)), Number(period.slice(5)), 1);
  const days = (now.getTime() - over.getTime()) / 86_400_000;
  return days >= 0 && days < (isYear(period) ? 31 : 14);
}

const KEY = "curio-recaps-seen";
function readSeen(): string[] {
  try {
    return JSON.parse(SecureStore.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}
export function markSeen(period: string) {
  const seen = [period, ...readSeen().filter((one) => one !== period)].slice(0, 12);
  SecureStore.setItemAsync(KEY, JSON.stringify(seen)).catch(() => {});
  return seen;
}

/** The newest recap that hasn't been opened yet, for the Brain page. A year goes first. */
export function useRecapNews() {
  const { data } = useApi<RecapInfo[]>(`/recaps?zone=${ZONE}`);
  const [seen, setSeen] = useState(readSeen);
  useFocusEffect(useCallback(() => setSeen(readSeen()), []));
  const news = data?.find(({ period }) => isNews(period) && !seen.includes(period)) ?? null;
  return { news, dismiss: () => news && setSeen(markSeen(news.period)) };
}
