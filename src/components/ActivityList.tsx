"use client";

import { Heart, type LucideIcon, MessageCircle, Orbit, Rabbit } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { seeActivity } from "@/app/people-actions";
import { Avatar } from "@/components/Avatar";
import { byDay, timeLabel } from "@/lib/dates";
import type { getActivity } from "@/lib/people";
import { useInBrowser } from "@/lib/use-in-browser";

type Event = Awaited<ReturnType<typeof getActivity>>[number];
const KINDS: Record<Event["kind"], { words: string; Icon: LucideIcon }> = {
  like: { words: " likes ", Icon: Heart },
  comment: { words: " commented on ", Icon: MessageCircle },
  save: { words: " added ", Icon: Rabbit },
  follow: { words: " follows your brain", Icon: Orbit },
};

export function ActivityList({ events }: { events: Event[] }) {
  const inBrowser = useInBrowser();
  const fresh = events.some((event) => event.isNew);
  useEffect(() => {
    if (fresh) seeActivity().catch(() => {});
  }, [fresh]);
  if (!inBrowser) return <div className="min-h-40" />;
  return byDay(events).map(({ day, entries }) => (
    <section key={day} className="flex flex-col gap-1">
      <h2 className="text-[15px] font-semibold">{day}</h2>
      {entries.map((event) => {
        const href = event.conceptId ? `/activity/${event.conceptId}` : event.by.isPublic ? `/u/${event.by.handle}` : null;
        return href ? (
          <Link key={event.id} href={href} transitionTypes={["nav-forward"]} className="row !gap-3.5 py-2">
            <What event={event} />
          </Link>
        ) : (
          <div key={event.id} className="flex min-h-15 items-center gap-3.5 py-2">
            <What event={event} />
          </div>
        );
      })}
    </section>
  ));
}

function What({ event }: { event: Event }) {
  const { words, Icon } = KINDS[event.kind];
  return (
    <>
      <span className="relative flex-none">
        <Avatar person={event.by} size={44} />
        <span aria-hidden="true" className={`absolute -right-1.5 -bottom-1 flex size-[23px] items-center justify-center rounded-full border-2 border-bg ${event.kind === "like" ? "bg-personal text-personal-tint" : "bg-fill text-on-fill"}`}>
          <Icon size={11} strokeWidth={2.6} />
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] leading-[21px] break-words">
          <b className="font-semibold">{event.by.name || "Someone"}</b>
          {words}
          {event.title && <b className="font-semibold">{event.title}</b>}
          {event.kind === "save" && " to their Rabbit Holes"}
        </span>
        {event.body !== null && <span className="line-clamp-2 text-soft">{event.body}</span>}
        <span className="block text-xs text-muted">{timeLabel(event.at)}</span>
      </span>
      {event.isNew && <span role="img" aria-label="New" className="size-[9px] flex-none rounded-full bg-accent" />}
    </>
  );
}
