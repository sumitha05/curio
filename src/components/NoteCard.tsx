"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CardLooks, SharePicture } from "@/components/CardLooks";
import { Segments } from "@/components/Segments";
import { CARD_WIDTH, cardStyles, drawNote, type Note, type Shape, SHAPES } from "@/lib/share-card";

/** Makes a note into a picture to share. `nameless` is when its writer has no name to put on it yet. */
export function NoteCard({ note, color, nameless }: { note: Note; color: string | null; nameless: boolean }) {
  const card = useRef<HTMLCanvasElement>(null);
  const [lookId, setLook] = useState("night");
  const [shape, setShape] = useState<Shape>("post");
  const [cut, setCut] = useState(false);
  const looks = cardStyles(color);
  const look = looks.find(({ id }) => id === lookId) ?? looks[0];
  const key = JSON.stringify([note, look, shape]);
  useEffect(() => {
    let old = false;
    const [note, look, shape] = JSON.parse(key);
    if (card.current) drawNote(card.current, note, look, shape, () => old).then((isCut) => !old && setCut(isCut));
    return () => {
      old = true;
    };
  }, [key]);
  return (
    <>
      <canvas ref={card} role="img" aria-label={`A card with this note on ${note.topic.title}${note.author.name ? `, by ${note.author.name}` : ""}`} className="mx-auto max-h-[56dvh] max-w-full rounded-[24px] shadow-[0_0_0_1px_var(--line)]" style={{ aspectRatio: `${CARD_WIDTH} / ${SHAPES[shape]}` }} />
      <CardLooks looks={looks} look={look} onLook={setLook} />
      <div className="mx-auto w-full max-w-sm">
        <Segments bare name="shape" label="Shape" initial={shape} onChange={setShape} options={[{ value: "post", label: "Post" }, { value: "story", label: "Story" }]} />
      </div>
      {cut && <p className="text-center text-[13px] text-muted">This note is long, so the card shows how it starts.</p>}
      {nameless && (
        <div className="flex flex-col gap-2.5">
          <p className="notice">Add your name and username, and they appear on your cards.</p>
          <Link href="/profile/edit" transitionTypes={["nav-forward"]} className="btn btn-outline">
            Add my name
          </Link>
        </div>
      )}
      <SharePicture card={card} name={`curio-${note.topic.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 40)}`} />
    </>
  );
}
