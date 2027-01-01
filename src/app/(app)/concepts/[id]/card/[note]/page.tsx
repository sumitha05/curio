import { notFound } from "next/navigation";
import { NoteCard } from "@/components/NoteCard";
import { StackPage } from "@/components/StackPage";
import { getConcept } from "@/lib/concepts";
import { noteText } from "@/lib/note-text";
import { getMe } from "@/lib/people";
import { requireUserId } from "@/lib/user";

/** Shares one of your own notes as a picture. */
export default async function NoteCardPage({ params }: PageProps<"/concepts/[id]/card/[note]">) {
  const userId = await requireUserId();
  const { id, note } = await params;
  const [found, me] = await Promise.all([getConcept(userId, id), getMe(userId)]);
  const entry = found?.timeline.find((one) => one.id === note);
  if (!found || !entry) notFound();
  return (
    <StackPage title="Share this note" back={`/concepts/${id}`}>
      <NoteCard note={{ topic: { title: found.concept.title, dots: found.concept.dots }, text: noteText(entry.html), image: entry.images[0] ?? null, author: { name: me.name, handle: me.handle ?? "", avatar: me.avatar } }} color={me.brainColor} nameless={!me.name || !me.handle} />
    </StackPage>
  );
}
