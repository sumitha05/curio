import { notFound } from "next/navigation";
import { NoteCard } from "@/components/NoteCard";
import { StackPage } from "@/components/StackPage";
import { noteText } from "@/lib/note-text";
import { getSharedTopic } from "@/lib/people";
import { requireUserId } from "@/lib/user";

/** Shares someone else's note as a picture, with their name on it. */
export default async function SharedNoteCardPage({ params }: PageProps<"/u/[handle]/[id]/card/[note]">) {
  const userId = await requireUserId();
  const { handle, id, note } = await params;
  const found = await getSharedTopic(userId, id);
  const entry = found?.timeline.find((one) => one.id === note);
  if (!found || !entry || found.person.handle !== handle) notFound();
  const { concept, person } = found;
  return (
    <StackPage title="Share this note" back={`/u/${handle}/${id}`}>
      <NoteCard note={{ topic: { title: concept.title, dots: concept.dots }, text: noteText(entry.html), image: entry.images[0] ?? null, author: { name: person.name, handle: person.handle, avatar: person.avatar } }} color={person.color} nameless={false} />
    </StackPage>
  );
}
