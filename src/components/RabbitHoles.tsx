"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useTransition } from "react";
import { startConcept } from "@/app/actions";
import { Cover } from "@/components/Cover";
import type { getRabbitHoles } from "@/lib/concepts";
import { siteOf } from "@/lib/link";

type Hole = Awaited<ReturnType<typeof getRabbitHoles>>[number];

/** What was saved to explore later, to swipe through. */
export function RabbitHoles({ holes }: { holes: Hole[] }) {
  return (
    <section id="rabbit-holes" aria-label="Rabbit Holes" className="flex scroll-mt-6 flex-col gap-2">
      <h2 className="heading">Rabbit Holes</h2>
      {holes.length === 0 ? (
        <p className="text-[15px] text-muted">Nothing waiting. To keep something for later, press + and choose “Explore later”.</p>
      ) : (
        <ul className="-mx-5 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pb-2 md:-mx-8 md:scroll-px-8 md:px-8">
          {holes.map((hole) => (
            <HoleCard key={hole.id} hole={hole} />
          ))}
        </ul>
      )}
    </section>
  );
}

function HoleCard({ hole }: { hole: Hole }) {
  const [busy, start] = useTransition();
  const about = hole.from ? `From ${hole.from}` : hole.url ? siteOf(hole.url) : hole.shortDescription;
  return (
    <li className={`relative h-[214px] w-[168px] flex-none snap-start overflow-hidden rounded-[24px] bg-panel transition-opacity ${busy ? "opacity-60" : ""}`}>
      <Link href={`/concepts/${hole.id}`} transitionTypes={["nav-forward"]} className="flex h-full flex-col hover:opacity-85">
        <Cover topic={{ ...hole, isMaster: false, exploreLater: true }} gap={8} className="h-[118px] flex-none" />
        <span className="mt-auto flex flex-col p-3.5 pr-14">
          <span className={`line-clamp-2 font-display tracking-[0.03em] break-words ${hole.title.split(" ").some((word) => word.length > 10) ? "text-[18px] leading-[21px]" : "text-[22px] leading-[25px]"}`}>{hole.title}</span>
          {about && <span className="truncate text-xs text-muted">{about}</span>}
        </span>
      </Link>
      <button type="button" aria-label={`Start exploring ${hole.title}`} title="Start exploring" disabled={busy} onClick={() => start(() => startConcept(hole.id))} className="absolute right-2.5 bottom-3 flex size-[42px] cursor-pointer items-center justify-center rounded-full bg-fill text-on-fill hover:opacity-90">
        <ArrowRight aria-hidden="true" size={20} />
      </button>
    </li>
  );
}
