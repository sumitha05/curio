"use client";

import { ImagePlus, Link as LinkIcon, Mic, Tag, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { searchConcepts } from "@/app/actions";
import { type ConceptMatch, ConceptPicker } from "@/components/ConceptPicker";
import { TypeBadge } from "@/components/Badges";
import { CreateForm } from "@/components/CreateForm";
import { TagInput } from "@/components/TagInput";
import { type Kind, TopicKind } from "@/components/TopicKind";
import { TypeTag } from "@/components/TypeTag";
import { VoiceBar } from "@/components/VoiceBar";
import { siteOf, takeLink } from "@/lib/link";
import { join, nameFrom } from "@/lib/spoken";
import { useVoice } from "@/lib/voice";

type Match = { id: string; title: string; shortDescription: string; isMaster: boolean; status: string };

export function CaptureForm({ exploring, knownTags }: { exploring?: ConceptMatch | null; knownTags: string[] }) {
  const [title, setTitle] = useState("");
  const [matches, setMatches] = useState<Match[]>([]);
  const [existing, setExisting] = useState<Match | null>(null);
  const [note, setNote] = useState("");
  const [link, setLink] = useState("");
  const [tagging, setTagging] = useState(false);
  const [kind, setKind] = useState<Kind>("child");
  const [photos, setPhotos] = useState<{ file: File; url: string }[]>([]);
  const picker = useRef<HTMLInputElement>(null);
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((url) => URL.revokeObjectURL(url)), []);
  function addPhotos(files: File[]) {
    const next = files.map((file) => ({ file, url: URL.createObjectURL(file) }));
    urls.current.push(...next.map(({ url }) => url));
    setPhotos((old) => [...old, ...next]);
  }
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(0);
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  // Look through saved concepts while typing, so an existing topic can be added to.
  function onTitleChange(value: string) {
    setTitle(value);
    if (timer.current) clearTimeout(timer.current);
    const request = ++latest.current;
    if (value.trim().length < 2) {
      setMatches([]);
      return;
    }
    timer.current = setTimeout(async () => {
      const found = await searchConcepts(value);
      if (request === latest.current) setMatches(found);
    }, 200);
  }

  // Spoken words go after what was already written. Without a name yet, the topic is called after the first of them.
  const written = useRef("");
  const voice = useVoice({
    onWords: (words) => setNote(join(written.current, words)),
    onEnd: (words, beforePause) => {
      if (!words || title.trim() || existing) return;
      const name = nameFrom(words, beforePause);
      onTitleChange(name);
      if (name.toLowerCase() === note.trim().replace(/[.!?]$/, "").toLowerCase()) setNote("");
    },
  });
  function speak() {
    written.current = note;
    voice.start();
  }

  /** A link in the title or the note becomes the topic's source. */
  function onText(value: string, before: string, set: (value: string) => void) {
    const found = link ? null : takeLink(value, before);
    if (found) setLink(found.url);
    set(found ? found.rest : value);
  }

  function pick(match: Match) {
    latest.current++;
    setExisting(match);
    if (match.isMaster || kind === "later") setKind("child");
    setMatches([]);
    setTimeout(() => noteRef.current?.focus(), 0);
  }

  function clear() {
    setExisting(null);
    setTitle("");
    setTimeout(() => titleRef.current?.focus(), 0);
  }

  return (
    <CreateForm photos={photos.map(({ file }) => file)} aria-label="Quick Capture" className="flex flex-col gap-4">
      {existing ? (
        <div className="flex flex-col gap-2">
          <span className="font-semibold">Adding to a concept you already have</span>
          <div className="flex min-h-14 items-center gap-3 rounded-[14px] bg-field px-4 ring-2 ring-accent">
            <span className="min-w-0 flex-1 truncate text-xl font-medium">{existing.title}</span>
            <button type="button" onClick={clear} className="min-h-11 cursor-pointer text-muted hover:text-accent">
              Change
            </button>
          </div>
          <input type="hidden" name="conceptId" value={existing.id} />
          <input type="hidden" name="title" value={existing.title} />
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <input
            ref={titleRef}
            aria-label="What did you find?"
            placeholder={link ? "What is it about?" : "What did you find?"}
            name="title"
            required
            autoFocus
            autoComplete="off"
            value={title}
            onChange={(event) => onText(event.target.value, title, onTitleChange)}
            className="field !min-h-14 text-xl font-medium"
          />
          {matches.length > 0 && (
            <div className="flex flex-col gap-1">
              <span className="text-[13px] text-muted">Already in Curio. Pick one to add to it, or carry on to make a new one:</span>
              <ul className="overflow-hidden rounded-[14px] bg-field">
                {matches.map((match) => (
                  <li key={match.id}>
                    <button type="button" onClick={() => pick(match)} className="flex min-h-11 w-full cursor-pointer flex-col justify-center px-4 py-2 text-left hover:bg-chip">
                      <span className="flex items-center gap-2 font-medium">
                        {match.title}
                        <TypeBadge status={match.status} />
                      </span>
                      {match.shortDescription && <span className="truncate text-[13px] text-muted">{match.shortDescription}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {!existing && <TypeTag />}

      <div className="rounded-[14px] bg-field has-[textarea:focus]:ring-2 has-[textarea:focus]:ring-accent">
        <textarea
          ref={noteRef}
          name="shortDescription"
          aria-label={existing ? "What’s new about it?" : "Note"}
          rows={3}
          readOnly={voice.on}
          value={note}
          onChange={(event) => onText(event.target.value, note, setNote)}
          placeholder={voice.on ? "Listening…" : existing ? "What’s new about it? Add a note or paste a link" : "Add a note or paste a link"}
          className="block w-full resize-none bg-transparent px-4 py-3 text-sm outline-none placeholder:text-muted"
        />
        {link && (
          <div className="flex items-center gap-2 pr-1 pb-1 pl-4 text-sm text-accent">
            <LinkIcon aria-hidden="true" size={16} className="flex-none" />
            <span className="min-w-0 flex-1 truncate">{siteOf(link)}</span>
            <button type="button" aria-label="Remove link" onClick={() => setLink("")} className="flex size-11 flex-none cursor-pointer items-center justify-center rounded-full text-muted hover:text-accent">
              <X aria-hidden="true" size={18} />
            </button>
            <input type="hidden" name="sourceUrl" value={link} />
          </div>
        )}
        {photos.length > 0 && (
          <ul data-unsaved className="flex flex-wrap gap-2 px-4 pb-2">
            {photos.map((photo, index) => (
              <li key={photo.url} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.url} alt={`Image ${index + 1}`} className="size-20 rounded-[14px] bg-panel object-cover" />
                <button type="button" aria-label={`Remove image ${index + 1}`} onClick={() => setPhotos(photos.filter((other) => other !== photo))} className="absolute top-1 right-1 flex size-7 cursor-pointer items-center justify-center rounded-full bg-black/70 text-white">
                  <X aria-hidden="true" size={14} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <input
          ref={picker}
          type="file"
          accept="image/*"
          multiple
          hidden
          aria-label="Images"
          onChange={(event) => {
            addPhotos([...(event.target.files ?? [])]);
            event.target.value = "";
          }}
        />
        <div className="flex flex-wrap">
          <button type="button" onClick={() => picker.current?.click()} className="flex min-h-11 cursor-pointer items-center gap-2 px-4 pb-1 text-sm text-muted hover:text-accent">
            <ImagePlus aria-hidden="true" size={16} className="text-accent" />
            Add images
          </button>
          {voice.available && !voice.on && (
            <button type="button" onClick={speak} className="flex min-h-11 cursor-pointer items-center gap-2 px-4 pb-1 text-sm text-muted hover:text-accent">
              <Mic aria-hidden="true" size={16} className="text-accent" />
              Speak
            </button>
          )}
          {!tagging && (
            <button type="button" onClick={() => setTagging(true)} className="flex min-h-11 cursor-pointer items-center gap-2 px-4 pb-1 text-sm text-muted hover:text-accent">
              <Tag aria-hidden="true" size={16} className="text-accent" />
              Add tags
            </button>
          )}
        </div>
      </div>
      {voice.problem && <p role="alert" className="notice">{voice.problem}</p>}
      {voice.on && <VoiceBar onStop={voice.stop} />}

      {tagging && <TagInput bare known={knownTags} />}

      {/* What is already being explored can't be left for later. The key matches the toggle to `kind` when the choices change. */}
      {!existing?.isMaster && <TopicKind key={existing ? "existing" : "new"} compact later={!existing} kind={kind} onChange={setKind} />}
      {/* A new Master topic starts an exploration, so it didn't come up during one. */}
      {kind !== "master" && (
        <div className="flex flex-col gap-2">
          <label htmlFor="fromConcept" className="label">
            Came up while exploring
          </label>
          <ConceptPicker name="fromConceptId" id="fromConcept" placeholder="Search your topics or #tags" excludeId={existing?.id} initial={exploring} />
        </div>
      )}

      <div className="flex gap-3 pt-1">
        <button type="submit" className="btn btn-primary min-h-12 flex-1 text-[15px]">
          Save
        </button>
        <button type="submit" name="then" value="another" className="btn btn-secondary min-h-12 flex-[1.4] !px-3 text-[15px] whitespace-nowrap">
          Save and add another
        </button>
      </div>
    </CreateForm>
  );
}
