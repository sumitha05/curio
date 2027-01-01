import { Link as LinkIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Avatar } from "@/components/Avatar";
import { Badges } from "@/components/Badges";
import { Comments } from "@/components/Comments";
import { Hero } from "@/components/Hero";
import { PageTransition } from "@/components/PageTransition";
import { PublicBar } from "@/components/PublicPage";
import { ReportButton } from "@/components/ReportButton";
import { ShareLink } from "@/components/ShareLink";
import { Timeline } from "@/components/Timeline";
import { TopicActions } from "@/components/TopicActions";
import { siteOf } from "@/lib/link";
import { getSharedTopic } from "@/lib/people";
import { plural } from "@/lib/recap-words";
import { getUserId } from "@/lib/user";

type Props = PageProps<"/u/[handle]/[id]">;

const find = cache(async (handle: string, id: string) => {
  const found = await getSharedTopic(await getUserId(), id);
  return found?.person.handle === handle ? found : null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle, id } = await params;
  const found = await find(handle, id);
  return { title: found ? `${found.concept.title}, from ${found.person.name}’s brain` : "Curio", description: found?.concept.shortDescription || undefined, robots: { index: false } };
}

/** A shared topic, for anyone with the link. Those who are signed in can like, comment on and save it. For its owner, it shows how others see it. */
export default async function SharedTopicPage({ params }: Props) {
  const { handle, id } = await params;
  const [userId, found] = await Promise.all([getUserId(), find(handle, id)]);
  if (!found) notFound();
  const { concept, person, mine, timeline, connections, sources, likes, liked, savedId, comments } = found;
  const base = `/u/${person.handle}`;
  const page = (
    <Hero
      topic={concept}
      back={userId ? base : undefined}
      actions={
        <>
          <ShareLink label="Share this topic" title={`${concept.title}, from ${person.name}’s brain on Curio`} path={`${base}/${id}`} />
          {userId && !mine && <ReportButton label="Report this topic" about={{ kind: "topic", target: id }} />}
        </>
      }
      heading={<h1 className="display text-[44px] leading-[48px] break-words">{concept.title}</h1>}
    >
      <div className="flex flex-col gap-4">
        <Link href={base} transitionTypes={["nav-forward"]} className="flex items-center gap-3 self-start hover:opacity-75">
          <Avatar person={person} size={40} />
          <span>
            <span className="block text-base font-semibold">{person.name || "Someone"}</span>
            <span className="block text-[13px] text-muted">@{person.handle}</span>
          </span>
        </Link>
        {concept.shortDescription && <p className="text-lg leading-7 break-words whitespace-pre-wrap">{concept.shortDescription}</p>}
        <Badges isMaster={concept.isMaster} status={concept.status} tags={concept.tags} />
      </div>

      {mine ? (
        <p className="notice">This is how others see it. {likes === 1 ? "1 person likes" : `${likes} people like`} it.</p>
      ) : userId ? (
        <TopicActions id={id} owner={person.name} likes={likes} liked={liked} saved={savedId !== null} />
      ) : (
        <p className="notice">
          {plural(likes, "like")}, {plural(comments.length, "comment")}.{" "}
          <Link href="/signin" className="font-semibold text-accent underline">
            Sign in
          </Link>{" "}
          to like, comment on or save this.
        </p>
      )}

      {timeline.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="heading">Notes</h2>
          <Timeline title={concept.title} entries={timeline} cards={userId ? `${base}/${id}/card` : undefined} />
        </section>
      )}

      {connections.length > 0 && (
        <section className="flex flex-col gap-1">
          <h2 className="heading">Connections</h2>
          {connections.map((one) => (
            <Link key={one.id} href={`${base}/${one.otherId}`} transitionTypes={["nav-forward"]} className="flex min-h-14 flex-col justify-center border-l-2 border-accent pl-4 hover:opacity-75">
              <span className="text-[13px] text-muted">{one.outgoing ? `${one.type} →` : `← ${one.type}`}</span>
              <span className="text-base font-semibold">{one.otherTitle}</span>
              {one.explanation && <span className="text-muted">{one.explanation}</span>}
            </Link>
          ))}
        </section>
      )}

      {sources.length > 0 && (
        <section>
          <h2 className="heading">Sources</h2>
          {sources.map(({ id: sourceId, title, url }) =>
            url ? (
              <a key={sourceId} href={url} target="_blank" rel="noreferrer nofollow" className="row !min-h-13 !gap-3.5 text-[15px]">
                <LinkIcon aria-hidden="true" size={18} className="flex-none text-accent" />
                <span className="min-w-0 truncate">{siteOf(url)}</span>
              </a>
            ) : (
              <p key={sourceId} className="flex min-h-13 items-center text-[15px]">{title}</p>
            ),
          )}
        </section>
      )}

      {userId && <Comments id={id} comments={comments} />}
    </Hero>
  );
  if (userId) return <PageTransition>{page}</PageTransition>;
  return (
    <main>
      <PublicBar app={`u/${person.handle}/${id}`} />
      {page}
    </main>
  );
}
