import Link from "next/link";
import type { ReactNode } from "react";
import { StackPage } from "@/components/StackPage";
import { getInsights } from "@/lib/insights";
import { requireUserId } from "@/lib/user";

const DOTS = 24; // in the longest row

/** What your brain is made of, each part with how it is worked out. */
export default async function InsightsPage() {
  const data = await getInsights(await requireUserId());
  if (!data.enough) {
    return (
      <StackPage title="Insights" back="/profile">
        <p className="empty">
          {data.topics < data.needed
            ? `Not enough ideas in here yet. Insights start at ${data.needed} topics of your own, and you have ${data.topics}. They show what you keep coming back to and how it all connects.`
            : "You have enough topics. Now connect a few of them, or give some the same tag, and your patterns will show up here."}
        </p>
      </StackPage>
    );
  }
  const most = data.tags[0]?.count ?? 1;
  return (
    <StackPage title="Insights" back="/profile">
      <Part title="What you return to" how="Your most used tags, by how many topics have them.">
        {data.tags.length === 0 && <None>Nothing yet. Add tags to your topics.</None>}
        {data.tags.map(({ tag, count }) => (
          <Link key={tag} href={`/concepts?tag=${encodeURIComponent(tag)}`} aria-label={`${tag}, ${count} topics`} className="flex flex-col gap-1.5 hover:opacity-75">
            <span className="flex text-[15px]">
              <b className="flex-1 font-semibold">#{tag}</b>
              <span className="text-muted">{count}</span>
            </span>
            <span className="flex gap-1">
              {Array.from({ length: DOTS }, (_, i) => (
                <span key={i} className={`aspect-square flex-1 rounded-full ${i < Math.max(1, Math.round((count / most) * DOTS)) ? "bg-accent" : "bg-raised"}`} />
              ))}
            </span>
          </Link>
        ))}
      </Part>
      <Part title="What holds it together" how="The topics with the most connections to others.">
        {data.hubs.length === 0 ? <None>Nothing yet. Connect your topics to each other.</None> : <List topics={data.hubs.map((hub) => ({ ...hub, about: `${hub.links} connections` }))} />}
      </Part>
      <Part title="What you remember best" how="Topics you answered “I remembered it” for in Revise, the longest run first.">
        {data.strongest.length === 0 ? <None>Nothing yet. Revise a topic first.</None> : <List topics={data.strongest.map((one) => ({ ...one, about: one.revisions === 1 ? "remembered once" : `${one.revisions} times in a row` }))} />}
      </Part>
      <Part title="What is slipping away" how="Topics you last answered “Not quite” for.">
        {data.slipping.length === 0 ? <None>Nothing is slipping.</None> : <List topics={data.slipping} />}
      </Part>
      <Part title="What stands alone" how="Topics that aren’t connected to anything.">
        <None>{data.alone === 0 ? "None. Everything is connected." : data.alone === 1 ? "1 topic" : `${data.alone} topics`}</None>
      </Part>
    </StackPage>
  );
}

function Part({ title, how, children }: { title: string; how: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <div>
        <h2 className="heading">{title}</h2>
        <p className="text-muted">{how}</p>
      </div>
      {children}
    </section>
  );
}

const None = ({ children }: { children: ReactNode }) => <p className="text-[15px] text-soft">{children}</p>;

function List({ topics }: { topics: { id: string; title: string; about?: string }[] }) {
  return (
    <ul>
      {topics.map((topic) => (
        <li key={topic.id}>
          <Link href={`/concepts/${topic.id}`} transitionTypes={["nav-forward"]} className="row !min-h-[46px] !gap-3">
            <span aria-hidden="true" className="size-[9px] flex-none rounded-full bg-accent" />
            <b className="min-w-0 flex-1 truncate text-base font-semibold">{topic.title}</b>
            {topic.about && <span className="text-[13px] text-muted">{topic.about}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}
