import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { DotArt } from "@/components/Dots";
import { StackPage } from "@/components/StackPage";
import { listRecaps } from "@/lib/recap";
import { isYear, periodName, plural } from "@/lib/recap-words";
import { requireUserId } from "@/lib/user";
import { getZone } from "@/lib/zone";

/** Every month and year to look back on. */
export default async function RecapsPage() {
  const recaps = await listRecaps(await requireUserId(), await getZone());
  return (
    <StackPage title="Recaps" back="/profile">
      {recaps.length === 0 && <p className="empty">It hasn’t been long enough for a recap yet. You get one when a month is over and you added at least 5 topics or notes in it. It shows what you added, when, and what you went deepest into.</p>}
      <ul className="flex flex-col gap-3">
        {recaps.map(({ period, topics, notes }) => (
          <li key={period}>
            <Link href={`/recaps/${period}`} className="row">
              <span className={`relative size-[54px] flex-none overflow-hidden rounded-[16px] ${isYear(period) ? "bg-fill text-on-fill" : "bg-tint text-accent"}`}>
                <DotArt words={period} form={isYear(period) ? "burst" : "ripple"} gap={7} />
              </span>
              <span className="flex-1">
                <span className="block text-base font-semibold">{periodName(period)}</span>
                <span className="block text-[13px] text-muted">{`${plural(topics, "new topic")}, ${plural(notes, "note")}`}</span>
              </span>
              <ChevronRight aria-hidden="true" size={20} className="text-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </StackPage>
  );
}
