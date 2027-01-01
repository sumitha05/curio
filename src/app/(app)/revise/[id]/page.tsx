import { notFound } from "next/navigation";
import { Revise } from "@/components/Revise";
import { StackPage } from "@/components/StackPage";
import { getConcept } from "@/lib/concepts";
import { getRevision } from "@/lib/revision";
import { requireUserId } from "@/lib/user";

/** Going back over a topic: first try to remember it, then check the notes. */
export default async function ReviseTopicPage({ params }: PageProps<"/revise/[id]">) {
  const userId = await requireUserId();
  const { id } = await params;
  const [found, revision] = await Promise.all([getConcept(userId, id), getRevision(userId)]);
  if (!found?.concept.isMaster) notFound();
  const { concept, connections, timeline } = found;
  const next = revision.topics.slice(0, revision.due).find((topic) => topic.id !== id);
  return (
    <StackPage title="Revise" back="/discoveries">
      <Revise key={id} id={id} title={concept.title} shortDescription={concept.shortDescription} timeline={timeline} connections={connections} next={next && { id: next.id, title: next.title }} />
    </StackPage>
  );
}
