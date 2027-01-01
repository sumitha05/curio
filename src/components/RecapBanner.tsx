"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { DotArt } from "@/components/Dots";
import { isYear, markSeen, monthName, plural, seenHere } from "@/lib/recap-words";

export type RecapNews = { period: string; topics: number; notes: number };

const never = () => () => {};

/** Says that a recap is ready. */
export function RecapBanner({ news: { period, topics, notes } }: { news: RecapNews }) {
  const [hidden, setHidden] = useState(false);
  // Coming back from the recap shows the page as it was, from before it was opened.
  const seen = useSyncExternalStore(never, () => seenHere().includes(period), () => false);
  if (hidden || seen) return null;
  const made = [topics > 0 && plural(topics, "new topic"), notes > 0 && plural(notes, "note")].filter(Boolean).join(", ");
  return (
    <div className="relative flex w-full items-center overflow-hidden rounded-[20px] bg-fill text-on-fill md:max-w-md">
      <span aria-hidden="true" className="absolute inset-y-0 right-0 w-48 opacity-30">
        <DotArt words={period} form={isYear(period) ? "burst" : "ripple"} gap={8} />
      </span>
      <Link href={`/recaps/${period}`} className="relative flex min-h-[68px] flex-1 flex-col justify-center py-2.5 pl-[18px] hover:opacity-85">
        <span className="font-display text-[23px] leading-7 tracking-[0.03em]">Your {isYear(period) ? period : monthName(period)} recap is here</span>
        <span className="text-[13px] text-on-fill-soft">{made || "See what you connected"}</span>
      </Link>
      <button
        type="button"
        aria-label="Hide this recap"
        onClick={() => {
          markSeen(period);
          setHidden(true);
        }}
        className="relative mr-1 flex size-11 cursor-pointer items-center justify-center rounded-full hover:bg-white/15"
      >
        <X aria-hidden="true" size={20} />
      </button>
    </div>
  );
}
