"use client";

import { ImagePlus, Mic, Pencil, Plus, Share2, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { deleteImage, deleteNote, saveNote, uploadImage } from "@/app/actions";
import { RichEditor, ToolButton, useRichEditor } from "@/components/RichEditor";
import { VoiceBar } from "@/components/VoiceBar";
import { byDay, timeLabel } from "@/lib/dates";
import { toJpeg } from "@/lib/shrink-image";
import { useInBrowser } from "@/lib/use-in-browser";
import { useVoice } from "@/lib/voice";

export type Entry = { id: string; at: string; html: string; images: string[] };

const ERRORS: Record<string, string> = {
  "image-limit": "This topic has all the images it can hold (60).",
  "photo-space": "Your photos have filled the space Curio has for them. Delete some to add more.",
  "image-invalid": "That image couldn’t be used. Try a different one.",
  "not-found": "This topic no longer exists.",
};

/** What was written about a topic, day by day. Without `conceptId` it is only for reading. `cards` is where a note, by its id, can be made into a picture to share. */
export function Timeline({ conceptId, title, entries, cards }: { conceptId?: string; title: string; entries: Entry[]; cards?: string }) {
  const inBrowser = useInBrowser();
  const [editing, setEditing] = useState<string | null>(null); // an entry's id, or "new"
  if (!inBrowser) return <div className="min-h-40" />;
  const close = () => setEditing(null);
  return (
    <div className="flex flex-col gap-5">
      {conceptId && editing === "new" && <Composer conceptId={conceptId} onClose={close} />}
      {conceptId && editing !== "new" && (
        <button type="button" onClick={() => setEditing("new")} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-[14px] bg-field px-4 text-left text-sm text-muted hover:text-ink">
          <Plus aria-hidden="true" size={18} className="text-accent" />
          Add a note or images
        </button>
      )}
      {conceptId && entries.length === 0 && editing !== "new" && <p className="empty">Nothing here yet. What you add shows up by date.</p>}
      {byDay(entries).map(({ day, entries }) => (
        <section key={day} aria-label={day} className="flex flex-col">
          <h3 className="pb-2 text-sm font-semibold">{day}</h3>
          <ol className="flex flex-col">
            {entries.map((entry) => (
              <li key={entry.id} className="relative border-l border-line pb-5 pl-5 last:pb-1">
                <span aria-hidden="true" className="absolute top-1.5 -left-[4.5px] size-2 rounded-full bg-accent" />
                {conceptId && editing === entry.id ? <Composer conceptId={conceptId} entry={entry} onClose={close} /> : <Note entry={entry} title={title} conceptId={conceptId} cards={cards} onEdit={() => setEditing(entry.id)} />}
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

function Note({ entry, title, conceptId, cards, onEdit }: { entry: Entry; title: string; conceptId?: string; cards?: string; onEdit: () => void }) {
  const [busy, start] = useTransition();
  return (
    <article className={`group flex flex-col gap-2.5 ${busy ? "opacity-50" : ""}`}>
      <div className="flex min-h-5 items-center gap-1">
        <time dateTime={entry.at} className="flex-1 text-xs text-muted">
          {timeLabel(entry.at)}
        </time>
        {cards && (
          <Link href={`${cards}/${entry.id}`} transitionTypes={["nav-forward"]} aria-label="Share note" title="Share" className="-my-2 flex size-9 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-accent">
            <Share2 aria-hidden="true" size={15} />
          </Link>
        )}
        {conceptId && (
          <span className="-my-2 flex">
            <button type="button" aria-label="Edit note" onClick={onEdit} className="flex size-9 cursor-pointer items-center justify-center rounded-full text-muted hover:bg-raised hover:text-accent">
              <Pencil aria-hidden="true" size={15} />
            </button>
            <button
              type="button"
              aria-label="Delete note"
              disabled={busy}
              onClick={() => confirm(entry.images.length > 0 ? "Delete this note and its images?" : "Delete this note?") && start(() => deleteNote(entry.id, conceptId))}
              className="flex size-9 cursor-pointer items-center justify-center rounded-full text-muted hover:bg-raised hover:text-accent"
            >
              <Trash2 aria-hidden="true" size={15} />
            </button>
          </span>
        )}
      </div>
      {/* Cleaned on the server before it was saved (lib/rich-text.ts). */}
      {entry.html && <div className="rich" dangerouslySetInnerHTML={{ __html: entry.html }} />}
      {entry.images.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {entry.images.map((id, index) => (
            <a key={id} href={`/images/${id}`} target="_blank" rel="noreferrer" className={entry.images.length === 1 ? "w-full max-w-md" : ""}>
              {/* Private pictures are served by our own route, so the image optimizer can't fetch them. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/images/${id}`} alt={`${title}, image ${index + 1}`} loading="lazy" className={`rounded-[14px] bg-panel object-cover ${entry.images.length === 1 ? "max-h-80 w-full" : "size-32"}`} />
            </a>
          ))}
        </div>
      )}
    </article>
  );
}

/** Writes a new entry, or changes one. */
function Composer({ conceptId, entry, onClose }: { conceptId: string; entry?: Entry; onClose: () => void }) {
  const editor = useRichEditor(entry?.html ?? "", "Write something…");
  const [kept, setKept] = useState(entry?.images ?? []);
  const [added, setAdded] = useState<{ file: File; url: string }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const picker = useRef<HTMLInputElement>(null);
  const saved = useRef(entry?.id ?? null); // so trying again after a failed image doesn't add the note twice
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((url) => URL.revokeObjectURL(url)), []);

  const addWords = (words: string) => void (words && editor?.chain().focus("end").insertContent({ type: "text", text: editor.isEmpty ? words : ` ${words}` }).run());
  const voice = useVoice({ onEnd: addWords });

  function add(files: File[]) {
    const next = files.map((file) => ({ file, url: URL.createObjectURL(file) }));
    urls.current.push(...next.map(({ url }) => url));
    setAdded((old) => [...old, ...next]);
  }

  function save() {
    if (!editor) return;
    addWords(voice.cancel()); // saving while still speaking
    if (editor.isEmpty && kept.length + added.length === 0) return setError("Write something or add an image first.");
    setError(null);
    start(async () => {
      try {
        saved.current = await saveNote(conceptId, saved.current, editor.isEmpty ? "" : editor.getHTML());
        if (!saved.current) return setError(ERRORS["not-found"]);
        for (const image of added) {
          const base64 = await toJpeg(image.file).catch(() => "");
          const problem = await uploadImage(conceptId, base64, saved.current);
          if (problem) return setError(ERRORS[problem] ?? ERRORS["image-invalid"]);
          setAdded((old) => old.filter((other) => other !== image));
        }
        for (const id of entry?.images ?? []) if (!kept.includes(id)) await deleteImage(id, conceptId);
        onClose();
      } catch {
        setError("That couldn’t be saved. Check your connection and try again.");
      }
    });
  }

  function cancel() {
    const changed = added.length > 0 || kept.length !== (entry?.images.length ?? 0) || (editor?.can().undo() ?? false);
    if (!changed || confirm("Close without saving?")) onClose();
  }

  const thumbs = [...kept.map((id) => ({ key: id, src: `/images/${id}`, remove: () => setKept(kept.filter((other) => other !== id)) })), ...added.map((image) => ({ key: image.url, src: image.url, remove: () => setAdded(added.filter((other) => other !== image)) }))];
  return (
    <div className="flex flex-col gap-3">
      <RichEditor editor={editor}>
        {voice.available && <ToolButton label={voice.on ? "Stop listening" : "Speak your note"} Icon={Mic} on={voice.on} onClick={voice.on ? voice.stop : voice.start} />}
        <ToolButton label="Add images" Icon={ImagePlus} onClick={() => picker.current?.click()} />
      </RichEditor>
      {voice.problem && <p role="alert" className="notice">{voice.problem}</p>}
      {voice.on && <VoiceBar words={voice.words} onStop={voice.stop} />}
      <input
        ref={picker}
        type="file"
        accept="image/*"
        multiple
        hidden
        aria-label="Images"
        onChange={(event) => {
          add([...(event.target.files ?? [])]);
          event.target.value = "";
        }}
      />
      {thumbs.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {thumbs.map((thumb, index) => (
            <li key={thumb.key} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={thumb.src} alt={`Image ${index + 1}`} className="size-24 rounded-[14px] bg-panel object-cover" />
              <button type="button" aria-label={`Remove image ${index + 1}`} onClick={thumb.remove} className="absolute top-1 right-1 flex size-7 cursor-pointer items-center justify-center rounded-full bg-black/70 text-white">
                <X aria-hidden="true" size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" className="notice">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button type="button" onClick={save} disabled={busy} className="btn btn-primary">
          {busy ? "Saving…" : entry ? "Save note" : "Add note"}
        </button>
        <button type="button" onClick={cancel} disabled={busy} className="btn btn-secondary">
          Cancel
        </button>
      </div>
    </div>
  );
}
