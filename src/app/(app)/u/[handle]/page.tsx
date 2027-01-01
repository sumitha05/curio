import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageTransition } from "@/components/PageTransition";
import { PersonView } from "@/components/PersonView";
import { PublicBar } from "@/components/PublicPage";
import { getPerson } from "@/lib/people";
import { getUserId } from "@/lib/user";

type Props = PageProps<"/u/[handle]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await getPerson(await getUserId(), (await params).handle);
  return { title: found ? `${found.person.name}’s brain on Curio` : "Curio", description: found?.person.bio || undefined, robots: { index: false } };
}

/** A shared brain, for anyone with the link: to turn and explore, or as a list. */
export default async function PersonPage({ params }: Props) {
  const userId = await getUserId();
  const found = await getPerson(userId, (await params).handle);
  if (!found) notFound();
  const view = <PersonView {...found} signedIn={userId !== null} />;
  if (userId) return <PageTransition>{view}</PageTransition>;
  return (
    <main className="flex min-h-dvh flex-col">
      <PublicBar app={`u/${found.person.handle}`} />
      {view}
    </main>
  );
}
