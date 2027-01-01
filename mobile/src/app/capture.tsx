import { useLocalSearchParams, useRouter } from "expo-router";
import { clearSharedPayloads, getSharedPayloads } from "expo-sharing";
import { Link, Mic, Tag, X } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, type ScrollViewInstance, type TextInputInstance, View } from "react-native";
import { Choice } from "@/components/Choice";
import { ConceptPicker, MatchList, Picked, useMatches } from "@/components/ConceptPicker";
import { Photos } from "@/components/Photos";
import { IconButton, StackScreen } from "@/components/Screen";
import { VoiceBar } from "@/components/VoiceBar";
import { TypeTag } from "@/components/TypeTag";
import { TagField } from "@/components/Tags";
import { Button, Field, Label, Notice, Txt } from "@/components/ui";
import { api, type ConceptStatus, type ConceptSummary, messageFor, type SameName, type Saved } from "@/lib/api";
import { useAskBeforeClosing } from "@/lib/ask-before-closing";
import { siteOf, takeLink } from "@/lib/link";
import { findTitle, readShare, repeatsTitle } from "@/lib/page-title";
import { type Photo, uploadPhoto } from "@/lib/photos";
import { useRevision } from "@/lib/revision";
import { join, nameFrom } from "@/lib/spoken";
import { useColor } from "@/lib/theme";
import { done } from "@/lib/touch";
import { useVoice } from "@/lib/voice";

type Kind = "master" | "child" | "later"; // "later" goes to the Rabbit Holes
const KINDS: { value: Kind; label: string }[] = [
  { value: "master", label: "Master topic" },
  { value: "child", label: "Child topic" },
  { value: "later", label: "Explore later" },
];

type Draft = { title: string; note: string; url: string; kind: Kind; existing: ConceptSummary | null; status: ConceptStatus; from: { id: string; title: string } | null; photos: Photo[]; tags: string[] };

export default function Capture() {
  const { shared } = useLocalSearchParams<{ shared?: string }>();
  // Sharing again while this screen is open starts a fresh form.
  return <CaptureForm key={shared ?? "new"} />;
}

function CaptureForm() {
  const color = useColor();
  const router = useRouter();
  const { refresh: refreshRevision } = useRevision();
  const params = useLocalSearchParams<{ from?: string; fromTitle?: string; shared?: string; first?: string }>();
  const [draft, setDraft] = useState<Draft>(() => {
    const share = params.shared ? readShare(getSharedPayloads().map((payload) => payload.value).join("\n").trim()) : null;
    // Without a link, a few shared words are the topic itself. Longer text is a note about it.
    const isTopic = share && !share.url && share.words.length <= 80 && !share.words.includes("\n");
    return {
      title: isTopic ? share.words : "",
      note: share && !isTopic ? share.words : "",
      url: share?.url ?? "",
      photos: [],
      tags: [],
      kind: "child",
      existing: null,
      status: "unverified",
      from: params.from ? { id: params.from, title: params.fromTitle ?? "" } : null,
    };
  });
  const [tagging, setTagging] = useState(false);
  const [busy, setBusy] = useState<"save" | "another" | null>(null);
  const [message, setMessage] = useState<{ text: string; alert?: boolean } | null>(null);
  const titleRef = useRef<TextInputInstance>(null);
  const noteRef = useRef<TextInputInstance>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const { title, note, url, kind, existing, from, photos, tags, status } = draft;
  const set = (change: Partial<Draft>) => setDraft((old) => ({ ...old, ...change }));
  /** A link in the title or the note becomes the topic's source. */
  const write = (field: "title" | "note", value: string) =>
    setDraft((old) => {
      const found = old.url ? null : takeLink(value, old[field]);
      return found ? { ...old, [field]: found.rest, url: found.url } : { ...old, [field]: value };
    });
  const startsHere = kind === "master" && !existing?.isMaster; // a new Master topic starts an exploration, so it didn’t come up during one
  const matches = useMatches(existing ? "" : title);

  // Spoken words go after what was already written. Without a name yet, the topic is called after the first of them.
  const written = useRef("");
  const voice = useVoice({
    onWords: (words) => set({ note: join(written.current, words) }),
    onEnd: (words, beforePause) =>
      setDraft((old) => {
        if (!words || old.title.trim() || old.existing) return old;
        const name = nameFrom(words, beforePause);
        return { ...old, title: name, note: repeatsTitle(old.note, name) ? "" : old.note };
      }),
  });
  function speak() {
    written.current = note;
    setMessage(null);
    voice.start();
  }

  const [unsent, setUnsent] = useState<{ saved: Saved; photos: Photo[] } | null>(null); // saved, but these photos didn't upload
  const filled = !!(title.trim() || note.trim() || url || existing || photos.length || tags.length);
  const allowClose = useAskBeforeClosing(filled, unsent ? "Close without adding the images?" : "Close without saving?", unsent ? `“${unsent.saved.title}” is already saved.` : "What you’ve added here will be lost.");

  // Bring a message into view once it is on screen: focusing the title can leave it hidden above.
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => scrollRef.current?.scrollTo({ y: 0 }), 150);
    return () => clearTimeout(timer);
  }, [message]);

  // Name the topic from the link, whether it was shared or pasted, unless a name is already there.
  const [readingLink, setReadingLink] = useState(false);
  useEffect(() => {
    if (!url) return;
    let live = true;
    const timer = setTimeout(async () => {
      setReadingLink(true);
      const found = await findTitle(url);
      if (!live) return;
      setReadingLink(false);
      if (!found) return;
      setDraft((old) => (old.title.trim() || old.existing ? old : { ...old, title: found, note: repeatsTitle(old.note, found) ? "" : old.note }));
    }, 300);
    return () => {
      live = false;
      clearTimeout(timer);
      setReadingLink(false);
    };
  }, [url]);

  async function sendPhotos(saved: Saved, waiting: Photo[], then: "save" | "another") {
    for (let i = 0; i < waiting.length; i++) {
      try {
        await uploadPhoto(saved.id, waiting[i], saved.noteId);
      } catch (error) {
        const left = waiting.slice(i);
        setUnsent({ saved, photos: left });
        setMessage({ text: `“${saved.title}” is saved, but ${left.length === 1 ? "one image wasn’t" : `${left.length} images weren’t`} added. ${messageFor(error)}`, alert: true });
        return;
      }
    }
    finish(saved, then);
  }

  function finish(saved: Saved, then: "save" | "another") {
    setUnsent(null);
    if (then === "save") {
      allowClose();
      if (saved.existed) return router.replace(`/concept/${saved.id}`);
      return router.dismissTo({ pathname: "/universe", params: { added: saved.id } }); // where it flies into the brain
    }
    const nextFrom = saved.nextFromId === saved.id ? { id: saved.id, title: saved.title } : saved.nextFromId ? from : null;
    setDraft({ title: "", note: "", url: "", kind: "child", existing: null, status: "unverified", from: nextFrom, photos: [], tags: [] });
    setTagging(false);
    done();
    setMessage({ text: `${saved.existed ? "Added to" : "Saved"} “${saved.title}”. What’s next?` });
    titleRef.current?.focus();
  }

  /** `sameName` is what was answered when a topic of the same name turned up. */
  async function save(then: "save" | "another", sameName?: { merge: string } | "new", named = title) {
    const spoken = voice.cancel(); // saving while still speaking
    const name = named.trim() || !spoken ? named : nameFrom(spoken, voice.beforePause());
    if (name !== title) set({ title: name });
    if (!existing && !name.trim()) {
      setMessage({ text: "Add what you found first.", alert: true });
      return titleRef.current?.focus();
    }
    setBusy(then);
    setMessage(null);
    try {
      const saved = await api<Saved | SameName>("/concepts", "POST", {
        conceptId: existing?.id ?? (typeof sameName === "object" ? sameName.merge : ""),
        // Choosing a type says this is a view of its own, so there is nothing to ask.
        sameName: sameName === "new" || status !== "unverified" ? "new" : "ask",
        status,
        title: existing?.title ?? name,
        shortDescription: name !== title && repeatsTitle(note, name) ? "" : note,
        sourceUrl: url,
        tags,
        isMaster: kind === "master",
        exploreLater: kind === "later",
        fromConceptId: startsHere ? "" : (from?.id ?? ""),
      });
      if (saved.duplicate) {
        const { id, title } = saved.duplicate;
        Alert.alert(`You already have “${title}”`, "Merge this into it, or keep both?", [
          { text: "Cancel", style: "cancel" },
          { text: "Keep both", onPress: () => save(then, "new", name) },
          { text: "Merge", onPress: () => save(then, { merge: id }, name) },
        ], { cancelable: true });
        return;
      }
      if (params.shared) clearSharedPayloads();
      refreshRevision();
      await sendPhotos(saved, photos, then);
    } catch (error) {
      setMessage({ text: messageFor(error), alert: true });
    } finally {
      setBusy(null);
    }
  }

  async function retryPhotos() {
    if (!unsent) return;
    setBusy("save");
    setMessage(null);
    await sendPhotos(unsent.saved, unsent.photos, "save");
    setBusy(null);
  }

  if (unsent) {
    return (
      <StackScreen title="Quick Capture" sheet>
        {message && <Notice alert>{message.text}</Notice>}
        <Button look="primary" title="Try the images again" busy={busy !== null} onPress={retryPhotos} />
        <Button title="Continue without them" disabled={busy !== null} onPress={() => finish(unsent.saved, "save")} />
      </StackScreen>
    );
  }

  return (
    <StackScreen title="Quick Capture" sheet ref={scrollRef}>
      {params.first && !message && <Txt tone="soft">You haven’t added anything yet. Add your first note.</Txt>}
      {message && <Notice alert={message.alert}>{message.text}</Notice>}
      {existing ? (
        <View style={{ gap: 8 }}>
          <Txt bold>Adding to a concept you already have</Txt>
          <Picked large title={existing.title} onChange={() => set({ existing: null, title: "" })} />
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          <Field ref={titleRef} large autoFocus={!params.shared} accessibilityLabel="What did you find?" placeholder="What did you find?" value={title} onChangeText={(value) => write("title", value)} />
          {readingLink && !title ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <ActivityIndicator size="small" color={color.muted} />
              <Txt size={13} tone="muted">Finding the topic’s name…</Txt>
            </View>
          ) : matches && matches.length > 0 && (
            <>
              <Txt size={13} tone="muted">Already in Curio. Pick one to add to it, or carry on to make a new one:</Txt>
              <MatchList
                matches={matches}
                onPick={(match) => {
                  set({ existing: match, kind: match.isMaster || kind === "later" ? "child" : kind });
                  setTimeout(() => noteRef.current?.focus(), 50);
                }}
              />
            </>
          )}
        </View>
      )}
      {!existing && <TypeTag value={status} onChange={(value) => set({ status: value })} />}
      <View style={{ borderRadius: 14, backgroundColor: color.field }}>
        <Field
          ref={noteRef}
          multiline
          editable={!voice.on}
          accessibilityLabel="Note"
          value={note}
          onChangeText={(value) => write("note", value)}
          placeholder={voice.on ? "Listening…" : existing ? "What’s new about it? Add a note or paste a link" : "Add a note or paste a link"}
          style={{ backgroundColor: "transparent", borderColor: "transparent" }}
        />
        {url !== "" && (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingLeft: 14 }}>
            <Link color={color.accent} size={18} />
            <Txt tone="accent" numberOfLines={1} style={{ flex: 1 }}>{siteOf(url)}</Txt>
            <IconButton label="Remove link" onPress={() => set({ url: "" })}>
              <X color={color.muted} size={18} />
            </IconButton>
          </View>
        )}
        <View style={{ padding: photos.length > 0 ? 12 : 0, paddingBottom: 0 }}>
          <Photos
            items={photos.map((photo) => ({ key: photo.uri, source: { uri: photo.uri } }))}
            busy={busy !== null}
            onAdd={(added) => setDraft((old) => ({ ...old, photos: [...old.photos, ...added.filter((a) => !old.photos.some((p) => p.uri === a.uri))] }))}
            onRemove={(uri) => setDraft((old) => ({ ...old, photos: old.photos.filter((photo) => photo.uri !== uri) }))}
          >
            {!voice.on && (
              <IconButton label="Speak your note" onPress={speak}>
                <Mic color={color.accent} size={22} />
              </IconButton>
            )}
            {!tagging && (
              <IconButton label="Add tags" onPress={() => setTagging(true)}>
                <Tag color={color.accent} size={22} />
              </IconButton>
            )}
          </Photos>
        </View>
      </View>
      {voice.problem && <Notice alert>{voice.problem}</Notice>}
      {voice.on && <VoiceBar voice={voice} />}
      {tagging && <TagField bare autoFocus tags={tags} onChange={(value) => set({ tags: value })} />}
      {/* What is already being explored can’t be left for later. */}
      {!existing?.isMaster && <Choice bare label="Topic type" options={existing ? KINDS.slice(0, 2) : KINDS} value={kind} onChange={(value) => set({ kind: value })} />}
      {!startsHere && (
        <View style={{ gap: 8 }}>
          <Label>Came up while exploring</Label>
          <ConceptPicker label="Came up while exploring" value={from} excludeId={existing?.id} onChange={(value) => set({ from: value })} />
        </View>
      )}
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Button look="primary" style={{ flex: 1 }} title="Save" busy={busy === "save"} disabled={busy !== null} onPress={() => save("save")} />
        <Button style={{ flex: 1.4, paddingHorizontal: 10 }} title="Save and add another" busy={busy === "another"} disabled={busy !== null} onPress={() => save("another")} />
      </View>
    </StackScreen>
  );
}
