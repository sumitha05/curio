import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badges } from "@/components/Badges";
import { PublicPage } from "@/components/PublicPage";
import { Timeline } from "@/components/Timeline";
import { getSharedTopic } from "@/lib/people";
import { getUserId } from "@/lib/user";

type Props = PageProps<"/u/[handle]/[id]">;

async function find(params: Props["params"]) {
  const { handle, id } = await params;
  const found = await getSharedTopic(await getUserId(), id);
  return found?.person.handle === handle ? found : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await find(params);
  return { title: found ? `${found.concept.title}, from ${found.person.name}’s brain` : "Curio", description: found?.concept.shortDescription || undefined, robots: { index: false } };
}

/** A shared topic, for anyone with the link. Liking, commenting and saving happen in the app. */
export default async function SharedTopicPage({ params }: Props) {
  const found = await find(params);
  if (!found) notFound();
  const { concept, person, timeline, connections, likes, comments } = found;
  return (
    <PublicPage app={`u/${person.handle}/${concept.id}`}>
      <header className="flex flex-col gap-2">
        <Link href={`/u/${person.handle}`} className="self-start text-sm text-accent hover:underline">
          From {person.name}’s brain
        </Link>
        <h1 className="display text-[44px] leading-[50px] break-words">{concept.title}</h1>
        {concept.shortDescription && <p className="max-w-prose text-lg text-soft">{concept.shortDescription}</p>}
        <Badges isMaster={concept.isMaster} status={concept.status} tags={concept.tags} />
        <p className="text-sm text-muted">
          {likes} {likes === 1 ? "like" : "likes"}, {comments.length} {comments.length === 1 ? "comment" : "comments"}
        </p>
      </header>
      {timeline.length > 0 && <Timeline title={concept.title} entries={timeline} />}
      {connections.length > 0 && (
        <section>
          <h2 className="display pb-2 text-2xl">Connections</h2>
          <ul className="flex flex-col gap-3">
            {connections.map((one) => (
              <li key={one.id}>
                <span className="block text-xs text-muted">{one.outgoing ? `${one.type} →` : `← ${one.type}`}</span>
                <Link href={`/u/${person.handle}/${one.otherId}`} className="font-semibold hover:text-accent">
                  {one.otherTitle}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </PublicPage>
  );
}
