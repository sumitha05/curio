import { Brain } from "lucide-react";
import Link from "next/link";
import { cardColor, TYPE_LOOKS } from "@/components/Badges";
import { Cover, type Covered } from "@/components/Cover";
import { TYPES } from "@/lib/types";

/** Cards in rows: two next to each other on a phone, and as many as fit on a larger screen. */
export const CARDS = "grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fill,minmax(220px,1fr))] md:gap-4";

/** A topic in the grid: its picture with its name on it, or its dots with a few words below. */
export function ConceptCard({ topic, href }: { topic: Covered & { shortDescription: string }; href: string }) {
  const { title, shortDescription, image, isMaster, status } = topic;
  const type = TYPES.find(({ value }) => value === status);
  const { Icon, look } = type ? TYPE_LOOKS[type.value] : { Icon: null, look: "" };
  const marks = (isMaster || type) && (
    <span className="absolute top-3.5 left-3.5 flex gap-1.5">
      {isMaster && (
        <span role="img" aria-label="Master topic" title="Master topic" className="flex size-7 items-center justify-center rounded-full bg-bg/85 text-accent">
          <Brain aria-hidden="true" size={15} />
        </span>
      )}
      {type && Icon && (
        <span role="img" aria-label={type.label} title={type.label} className={`flex size-7 items-center justify-center rounded-full ${look}`}>
          <Icon aria-hidden="true" size={14} />
        </span>
      )}
    </span>
  );
  const name = "font-display text-[25px] leading-[28px] tracking-[0.03em] line-clamp-3 break-words";
  return (
    <Link href={href} transitionTypes={["nav-forward"]} className={`relative flex h-full min-h-58 flex-col overflow-hidden rounded-[22px] transition-transform duration-200 hover:scale-[1.015] active:scale-[0.98] ${cardColor(topic) || "bg-panel"}`}>
      {image ? (
        <>
          <Cover topic={topic} className="!absolute inset-0" />
          <span aria-hidden="true" className="absolute inset-0 bg-linear-to-b from-[#0d1017]/0 from-35% to-[#0d1017]/85" />
          <span className={`${name} relative mt-auto p-3.5 text-white`}>{title}</span>
        </>
      ) : (
        <>
          <Cover topic={topic} className="h-28 flex-none" />
          <span className="flex flex-col gap-1 p-3.5">
            <span className={name}>{title}</span>
            {shortDescription && <span className="line-clamp-4 break-words text-soft">{shortDescription}</span>}
          </span>
        </>
      )}
      {marks}
    </Link>
  );
}
