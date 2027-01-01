import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badges } from "@/components/Badges";
import { PublicPage } from "@/components/PublicPage";
import { getPerson } from "@/lib/people";
import { getUserId } from "@/lib/user";

type Props = PageProps<"/u/[handle]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await getPerson(await getUserId(), (await params).handle);
  return { title: found ? `${found.person.name}’s brain on Curio` : "Curio", description: found?.person.bio || undefined, robots: { index: false } };
}

/** A shared brain, for anyone with the link. */
export default async function PersonPage({ params }: Props) {
  const { handle } = await params;
  const found = await getPerson(await getUserId(), handle);
  if (!found) notFound();
  const { person, topics } = found;
  return (
    <PublicPage app={`u/${person.handle}`}>
      <header>
        <h1 className="display text-[44px] leading-[50px]">{person.name}</h1>
        <p className="text-muted">@{person.handle}</p>
        {person.bio && <p className="max-w-prose pt-3 text-soft">{person.bio}</p>}
      </header>
      {topics.length === 0 && <p className="empty">Nothing shared yet.</p>}
      <ul className="columns-1 gap-4 sm:columns-2">
        {topics.map((topic) => (
          <li key={topic.id} className="break-inside-avoid pb-4">
            <Link href={`/u/${person.handle}/${topic.id}`} className="card block overflow-hidden hover:bg-raised">
              {/* Served by our own route, which checks that the topic is still shared. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {topic.image && <img src={`/images/${topic.image}`} alt="" loading="lazy" className="max-h-56 w-full object-cover" />}
              <span className="flex flex-col gap-1 p-5">
                <span className="display text-2xl">{topic.title}</span>
                {topic.shortDescription && <span className="text-sm text-soft">{topic.shortDescription}</span>}
                <Badges isMaster={topic.isMaster} status={topic.status} tags={topic.tags} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </PublicPage>
  );
}
