"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { TypeBadge } from "@/components/Badges";
import type { Discovery } from "@/lib/concepts";

const START = 32; // under the middle of the Master topic's picture
const ROW = 52;
const STEP = 28; // how much further in each find starts than what it was found from
const FIRST = 6; // the rest open on request
const DEEPEST = 5; // very deep trails stop moving in, so the names keep their room

type Stop = { topic: Discovery; x: number; y: number; from: { x: number; y: number } };

/** A path sways a little on its way down. */
const sway = (from: { x: number; y: number }, y: number) => from.x + 4 * Math.sin((y - from.y) / 24);

/** What a Master topic led to, as a glowing path that branches where one find led to more. */
export function Trail({ discoveries }: { discoveries: Discovery[] }) {
  const [all, setAll] = useState(false);
  const stops = useMemo(() => {
    const stops: Stop[] = [];
    const walk = (topics: Discovery[], from: Stop["from"], depth: number) => {
      for (const topic of topics) {
        const stop = { topic, from, x: START + Math.min(depth, DEEPEST) * STEP, y: stops.length * ROW + ROW / 2 + 6 };
        stops.push(stop);
        walk(topic.discoveries, stop, depth + 1);
      }
    };
    walk(discoveries, { x: START, y: 0 }, 1);
    return stops;
  }, [discoveries]);
  const shown = all || stops.length <= FIRST + 1 ? stops : stops.slice(0, FIRST);

  // Each topic's path goes down to its last find, and a branch leaves it for every one.
  const path = useMemo(() => {
    const ends = new Map<Stop["from"], number>();
    let d = "";
    for (const { from, x, y } of shown) {
      const leaves = y - 20;
      ends.set(from, leaves);
      d += `M${sway(from, leaves).toFixed(1)} ${leaves}Q${sway(from, leaves).toFixed(1)} ${y} ${x} ${y}`;
    }
    for (const [from, end] of ends) {
      d += `M${from.x} ${from.y}`;
      for (let y = from.y + 5; y < end; y += 5) d += `L${sway(from, y).toFixed(1)} ${y}`;
      d += `L${sway(from, end).toFixed(1)} ${end}`;
    }
    return d;
  }, [shown]);

  if (stops.length === 0) return null;
  const width = START + (DEEPEST + 1) * STEP;
  const height = shown.length * ROW + 10;
  return (
    <div>
      <div className="relative" style={{ height }}>
        <svg aria-hidden="true" width={width} height={height} className="pointer-events-none absolute">
          <path d={path} fill="none" strokeWidth={9} strokeLinecap="round" opacity={0.13} className="stroke-accent" />
          <path d={path} fill="none" strokeWidth={2} strokeLinecap="round" opacity={0.75} className="stroke-accent" />
          {shown.map(({ topic, x, y }) => (
            <g key={topic.id} className={topic.status === "personal" ? "text-personal" : "text-accent"}>
              <circle cx={x} cy={y} r={topic.isMaster ? 15 : 12} fill="currentColor" opacity={0.2} />
              <circle cx={x} cy={y} r={topic.isMaster ? 8 : 5.5} className={topic.isMaster ? "fill-bg" : "fill-current"} stroke="currentColor" strokeWidth={topic.isMaster ? 3 : 0} />
            </g>
          ))}
        </svg>
        <ol>
          {shown.map(({ topic, x, y }) => (
            <li key={topic.id} className="absolute right-0 flex" style={{ left: x + 20, top: y - ROW / 2, height: ROW }}>
              <Link href={`/concepts/${topic.id}`} transitionTypes={["nav-forward"]} className="flex min-w-0 items-center gap-2 hover:opacity-70">
                <span className={`line-clamp-2 text-base leading-5 break-words ${topic.isMaster ? "font-semibold" : ""}`}>{topic.title}</span>
                {topic.isMaster && <span className="sr-only">Master topic</span>}
                <TypeBadge status={topic.status} />
              </Link>
            </li>
          ))}
        </ol>
      </div>
      {shown.length < stops.length && (
        <button type="button" onClick={() => setAll(true)} className="btn !px-0 text-accent" style={{ marginLeft: START + STEP + 20 }}>
          Follow {stops.length - shown.length} more
        </button>
      )}
    </div>
  );
}
