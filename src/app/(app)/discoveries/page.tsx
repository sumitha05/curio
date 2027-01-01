import { Plus, RotateCcw } from "lucide-react";
import Link from "next/link";
import { TypeBadge } from "@/components/Badges";
import { Cover } from "@/components/Cover";
import { DotArt } from "@/components/Dots";
import { PageTransition } from "@/components/PageTransition";
import { RabbitHoles } from "@/components/RabbitHoles";
import { Trail } from "@/components/Trail";
import { type Discovery, getDiscoveries, getRabbitHoles } from "@/lib/concepts";
import { getRevision } from "@/lib/revision";
import { requireUserId } from "@/lib/user";

export default async function DiscoveriesPage() {
  const userId = await requireUserId();
  const [masters, holes, revision] = await Promise.all([getDiscoveries(userId), getRabbitHoles(userId), getRevision(userId)]);
  return (
    <PageTransition>
      <div className="mx-auto flex max-w-3xl flex-col gap-7 p-5 md:p-8">
        <h1 className="display text-[35px] leading-[43px]">Curios</h1>
        <Revise waiting={revision.topics.slice(0, revision.due)} />
        <RabbitHoles holes={holes} />
        {masters.length === 0 ? (
          <p className="empty">No trails yet. Press + and choose “Master topic” for something you want to explore, and what it leads you to follows from it here.</p>
        ) : (
          <section className="flex flex-col gap-7">
            <h2 className="heading">Your trails</h2>
            {masters.map((master) => (
              <MasterTrail key={master.id} master={master} />
            ))}
          </section>
        )}
      </div>
    </PageTransition>
  );
}

/** What is waiting to be gone back over. One topic opens at once, and more are listed first. */
function Revise({ waiting }: { waiting: { id: string; title: string }[] }) {
  const [next, second] = waiting;
  if (!next) return null;
  const names = second && (waiting.length === 2 ? `${next.title} and ${second.title}` : `${next.title}, ${second.title} and ${waiting.length - 2} more`);
  return (
    <Link href={second ? "/revise" : `/revise/${next.id}`} transitionTypes={["nav-forward"]} aria-label={second ? `Revise ${waiting.length} topics` : `Revise ${next.title}`} className="relative flex min-h-24 items-center gap-3.5 overflow-hidden rounded-[24px] bg-fill p-[18px] text-on-fill transition-transform duration-200 active:scale-[0.98]">
      <span aria-hidden="true" className={`absolute inset-y-0 right-0 w-3/5 ${names ? "opacity-15" : "opacity-35"}`}>
        <DotArt words={next.title} form="ripple" gap={10} />
      </span>
      <span className="relative min-w-0 flex-1">
        <span className="block text-on-fill-soft">Time to revise</span>
        <span className="block font-display text-[28px] leading-[34px] tracking-[0.03em] break-words">{second ? `${waiting.length} topics` : next.title}</span>
        {names && <span className="line-clamp-2 text-on-fill-soft">{names}</span>}
      </span>
      <span className="relative flex size-11 flex-none items-center justify-center rounded-full bg-on-fill text-[#2a42aa]">
        <RotateCcw aria-hidden="true" size={20} />
      </span>
    </Link>
  );
}

function MasterTrail({ master }: { master: Discovery }) {
  const glow = master.status === "personal" ? "border-personal shadow-[0_0_18px_color-mix(in_srgb,var(--personal)_35%,transparent)]" : "border-accent shadow-[0_0_18px_color-mix(in_srgb,var(--accent)_35%,transparent)]";
  return (
    <article>
      <div className="relative flex items-center gap-3.5">
        {/* The path starts behind the picture, however high the name is. */}
        {master.discoveries.length > 0 && <span aria-hidden="true" className="absolute top-1/2 bottom-0 left-[31px] w-0.5 bg-accent opacity-75" />}
        <Link href={`/concepts/${master.id}`} transitionTypes={["nav-forward"]} className="flex relative min-w-0 flex-1 items-center gap-3.5 hover:opacity-80">
          <span className={`size-16 flex-none overflow-hidden rounded-full border-2 bg-bg ${glow}`}>
            <Cover topic={master} gap={6} className="size-full" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5">
            <h3 className="display line-clamp-2 text-[28px] leading-[32px] break-words">{master.title}</h3>
            {master.status !== "unverified" ? <TypeBadge status={master.status} /> : master.shortDescription && <span className="max-w-full truncate text-muted">{master.shortDescription}</span>}
          </span>
        </Link>
        <Link href={`/capture?from=${master.id}`} aria-label={`Add a curio to ${master.title}`} title="Add a curio" className="icon-button">
          <Plus aria-hidden="true" size={24} />
        </Link>
      </div>
      <Trail discoveries={master.discoveries} />
    </article>
  );
}
