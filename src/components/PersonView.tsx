"use client";

import { Ban, Ellipsis, Flag, Orbit } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { block, follow } from "@/app/people-actions";
import { Avatar } from "@/components/Avatar";
import { BackButton } from "@/components/BackButton";
import { CARDS, ConceptCard } from "@/components/ConceptCard";
import { GraphView } from "@/components/GraphView";
import { type Reported, ReportSheet } from "@/components/ReportSheet";
import { Segments } from "@/components/Segments";
import { ShareLink } from "@/components/ShareLink";
import { Dialog } from "@/components/Sheet";
import type { getPerson } from "@/lib/people";
import { plural } from "@/lib/recap-words";
import { useAct } from "@/lib/use-act";

type Visited = NonNullable<Awaited<ReturnType<typeof getPerson>>>;

export function PersonView({ person, brainColor, graph, topics, signedIn }: Visited & { signedIn: boolean }) {
  const router = useRouter();
  const [view, setView] = useState<"brain" | "topics">("brain");
  const [menu, setMenu] = useState<"more" | "block" | null>(null);
  const [reported, setReported] = useState<Reported | null>(null);
  const [justFollowed, setJustFollowed] = useState(false);
  const following = useAct();
  const blocking = useAct();
  const others = signedIn && !person.mine;

  const toggleFollow = () => following.run(() => follow(person.handle, !person.following), () => setJustFollowed(!person.following));

  return (
    <div className={`flex flex-col gap-3 pt-3 ${view === "brain" && topics.length > 0 ? `${signedIn ? "h-[calc(100dvh-var(--bottom-nav))] md:h-dvh" : "h-[calc(100dvh-4.25rem)]"} min-h-[34rem]` : "pb-8"}`}>
      <header className="flex flex-none flex-col gap-3 px-5 md:px-8">
        <div className="flex items-center gap-2.5">
          {signedIn && <BackButton href="/people" className="-ml-3" />}
          <Avatar person={person} size={signedIn ? 42 : 56} />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg leading-6 font-semibold">{person.name || "Someone"}</h1>
            <p className="truncate text-[13px] text-muted">@{person.handle}</p>
          </div>
          <ShareLink label="Share this brain" title={`${person.name}’s brain on Curio`} path={`/u/${person.handle}`} />
          {others && (
            <button type="button" aria-label="More" onClick={() => setMenu("more")} className="icon-button">
              <Ellipsis aria-hidden="true" size={23} />
            </button>
          )}
        </div>
        {person.mine && <p className="notice">This is how others see your brain.</p>}
        {person.bio && <p className="max-w-prose text-[15px] leading-[22px] break-words text-soft">{person.bio}</p>}
        {others && (
          <div className="flex items-center gap-3.5">
            <button type="button" aria-pressed={person.following} aria-label={person.following ? "In your orbit. Stop following" : "Follow this brain"} disabled={following.busy} onClick={toggleFollow} className={`btn min-h-[46px] ${person.following ? "btn-outline" : "btn-primary"}`}>
              <Orbit aria-hidden="true" size={19} />
              {person.following ? "In your orbit" : "Follow"}
            </button>
            <p role="status" className="flex-1 text-[13px] text-muted">
              {justFollowed && person.following ? "It circles your brain now, and glows when there’s something new." : person.followers === 0 ? "Follow to have it circle your brain." : plural(person.followers, "follower")}
            </p>
          </div>
        )}
        {(following.error ?? blocking.error) && <p role="alert" className="notice">{following.error ?? blocking.error}</p>}
        {topics.length > 0 && (
          <div className="w-full max-w-md">
            <Segments
              bare
              name="view"
              label="Show"
              initial={view}
              onChange={setView}
              options={[
                { value: "brain", label: "Brain" },
                { value: "topics", label: plural(topics.length, "topic") },
              ]}
            />
          </div>
        )}
      </header>
      {topics.length === 0 && <p className="empty mx-5 md:mx-8">{person.name} hasn’t shared any topics yet.</p>}
      {topics.length > 0 && view === "brain" && (
        <div className="min-h-0 flex-1">
          <GraphView {...graph} tint={brainColor} visiting={person.handle} />
        </div>
      )}
      {topics.length > 0 && view === "topics" && (
        <ul className={`${CARDS} px-5 md:px-8`}>
          {topics.map((topic) => (
            <li key={topic.id}>
              <ConceptCard topic={topic} href={`/u/${person.handle}/${topic.id}`} />
            </li>
          ))}
        </ul>
      )}
      {menu && (
        <Dialog key={menu} label={menu === "more" ? "More" : `Block ${person.name}?`} onClose={() => setMenu(null)}>
          {menu === "more" ? (
            <div className="flex flex-col md:pr-12">
              <button
                type="button"
                className="row"
                onClick={() => {
                  setMenu(null);
                  setReported({ kind: "person", target: person.handle });
                }}
              >
                <Flag aria-hidden="true" size={21} className="text-accent" />
                <span className="text-base font-semibold">Report</span>
              </button>
              <button type="button" className="row" onClick={() => setMenu("block")}>
                <Ban aria-hidden="true" size={21} className="text-accent" />
                <span>
                  <span className="block text-base font-semibold">Block</span>
                  <span className="block text-[13px] text-muted">You won’t see each other any more.</span>
                </span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <h2 className="display pr-12 text-[30px] leading-[36px]">Block {person.name}?</h2>
              <p className="text-[15px] leading-[22px] text-soft">You won’t see each other’s brain or comments any more. They aren’t told. You can undo this in Settings.</p>
              <button
                type="button"
                disabled={blocking.busy}
                className="btn btn-primary min-h-12"
                onClick={() =>
                  blocking.run(async () => {
                    const problem = await block(person.handle, true);
                    if (!problem) router.replace("/people");
                    return problem;
                  })
                }
              >
                Block
              </button>
            </div>
          )}
        </Dialog>
      )}
      <ReportSheet about={reported} onClose={() => setReported(null)} />
    </div>
  );
}
