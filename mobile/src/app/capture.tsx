import { useLocalSearchParams, usePreventRemove, useRouter } from "expo-router";
import { clearSharedPayloads, getSharedPayloads } from "expo-sharing";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, type ScrollViewInstance, type TextInputInstance, View } from "react-native";
import { TopicKind } from "@/components/Choice";
import { ConceptPicker, MatchList, Picked, useMatches } from "@/components/ConceptPicker";
import { Photos } from "@/components/Photos";
import { StackScreen } from "@/components/Screen";
import { Button, Field, Label, Notice, Txt } from "@/components/ui";
import { api, type ConceptMatch, messageFor, type Saved } from "@/lib/api";
import { findTitle, readShare, repeatsTitle } from "@/lib/page-title";
import { type Photo, uploadPhoto } from "@/lib/photos";
import { useColor } from "@/lib/theme";

const LINK = /^https?:\/\/\S+\.\S+$/i;

type Draft = { title: string; note: string; url: string; isMaster: boolean; existing: ConceptMatch | null; from: { id: string; title: string } | null; photos: Photo[] };

export default function Capture() {
  const { shared } = useLocalSearchParams<{ shared?: string }>();
  // Sharing again while this screen is open starts a fresh form.
  return <CaptureForm key={shared ?? "new"} />;
}

function CaptureForm() {
  const color = useColor();
  const router = useRouter();
  const params = useLocalSearchParams<{ from?: string; fromTitle?: string; shared?: string }>();
  const [draft, setDraft] = useState<Draft>(() => {
    const share = params.shared ? readShare(getSharedPayloads().map((payload) => payload.value).join("\n").trim()) : null;
    // Without a link, a few shared words are the topic itself. Longer text is a note about it.
    const isTopic = share && !share.url && share.words.length <= 80 && !share.words.includes("\n");
    return {
      title: isTopic ? share.words : "",
      note: share && !isTopic ? share.words : "",
      url: share?.url ?? "",
      photos: [],
      isMaster: false,
      existing: null,
      from: params.from ? { id: params.from, title: params.fromTitle ?? "" } : null,
    };
  });
  const [busy, setBusy] = useState<"save" | "another" | null>(null);
  const [message, setMessage] = useState<{ text: string; alert?: boolean } | null>(null);
  const titleRef = useRef<TextInputInstance>(null);
  const noteRef = useRef<TextInputInstance>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const { title, note, url, isMaster, existing, from, photos } = draft;
  const set = (change: Partial<Draft>) => setDraft((old) => ({ ...old, ...change }));
  const matches = useMatches(existing ? "" : title);

  // Ask before closing throws away what was filled in, however it is closed: Close, back, or pulling the sheet down.
  const [done, setDone] = useState(false);
  const asking = useRef(false);
  const [unsent, setUnsent] = useState<{ saved: Saved; photos: Photo[] } | null>(null); // saved, but these photos didn't upload
  const filled = !!(title.trim() || note.trim() || url.trim() || existing || photos.length);
  const allowClose = usePreventRemove(filled && !done, ({ repeat }) => {
    if (asking.current) return;
    asking.current = true;
    const answer = (close: boolean) => {
      asking.current = false;
      if (!close) return;
      setDone(true);
      repeat();
    };
    Alert.alert(
      unsent ? "Close without adding the images?" : "Close without saving?",
      unsent ? `“${unsent.saved.title}” is already saved.` : "What you’ve added here will be lost.",
      [
        { text: "Keep editing", style: "cancel", onPress: () => answer(false) },
        { text: "Close", style: "destructive", onPress: () => answer(true) },
      ],
      { cancelable: true, onDismiss: () => answer(false) },
    );
  });

  // Bring a message into view once it is on screen: focusing the title can leave it hidden above.
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => scrollRef.current?.scrollTo({ y: 0 }), 150);
    return () => clearTimeout(timer);
  }, [message]);

  // Name the topic from the link, whether it was shared or pasted, unless a name is already there.
  const [readingLink, setReadingLink] = useState(false);
  const link = url.trim();
  useEffect(() => {
    if (!LINK.test(link)) return;
    let live = true;
    const timer = setTimeout(async () => {
      setReadingLink(true);
      const found = await findTitle(link);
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
  }, [link]);

  async function sendPhotos(saved: Saved, waiting: Photo[], then: "save" | "another") {
    for (let i = 0; i < waiting.length; i++) {
      try {
        await uploadPhoto(saved.id, waiting[i]);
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
      setDone(true);
      allowClose();
      return router.replace(`/concept/${saved.id}`);
    }
    const nextFrom = saved.nextFromId === saved.id ? { id: saved.id, title: saved.title } : saved.nextFromId ? from : null;
    setDraft({ title: "", note: "", url: "", isMaster: false, existing: null, from: nextFrom, photos: [] });
    setMessage({ text: `${saved.existed ? "Added to" : "Saved"} “${saved.title}”. What’s next?` });
    titleRef.current?.focus();
  }

  async function save(then: "save" | "another") {
    if (!existing && !title.trim()) {
      setMessage({ text: "Add what you found first.", alert: true });
      return titleRef.current?.focus();
    }
    if (link && !LINK.test(link)) {
      return setMessage({ text: "That source link doesn’t look right. It should start with https://", alert: true });
    }
    setBusy(then);
    setMessage(null);
    try {
      const saved = await api<Saved>("/concepts", "POST", {
        conceptId: existing?.id ?? "",
        title: existing?.title ?? title,
        shortDescription: note,
        sourceUrl: link,
        isMaster,
        fromConceptId: from?.id ?? "",
      });
      if (params.shared) clearSharedPayloads();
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
      {message && <Notice alert={message.alert}>{message.text}</Notice>}
      {existing ? (
        <View style={{ gap: 8 }}>
          <Txt bold>Adding to a concept you already have</Txt>
          <Picked large title={existing.title} onChange={() => set({ existing: null, title: "" })} />
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          <Txt bold>What did you find?</Txt>
          <Field ref={titleRef} large autoFocus={!params.shared} accessibilityLabel="What did you find?" value={title} onChangeText={(value) => set({ title: value })} />
          {readingLink && !title ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <ActivityIndicator size="small" color={color.muted} />
              <Txt size={13} tone="muted">Finding the topic’s name…</Txt>
            </View>
          ) : matches && matches.length > 0 ? (
            <>
              <Txt size={13} tone="muted">Already in Curio. Pick one to add to it:</Txt>
              <MatchList
                matches={matches}
                onPick={(match) => {
                  set({ existing: match });
                  setTimeout(() => noteRef.current?.focus(), 50);
                }}
              />
            </>
          ) : (
            <Txt size={13} tone="muted">Only the term is required. Everything else can wait.</Txt>
          )}
        </View>
      )}
      {existing?.isMaster ? <Txt tone="muted">This is a Master topic.</Txt> : <TopicKind isMaster={isMaster} onChange={(value) => set({ isMaster: value })} />}
      <View style={{ gap: 8 }}>
        <Label optional>{existing ? "What’s new about it?" : "Short note"}</Label>
        <Field ref={noteRef} multiline accessibilityLabel="Short note" value={note} onChangeText={(value) => set({ note: value })} placeholder={existing ? "Added to this concept’s notes" : "What is it, in your own words?"} />
      </View>
      <View style={{ gap: 8 }}>
        <Label optional>Images</Label>
        <Photos
          items={photos.map((photo) => ({ key: photo.uri, source: { uri: photo.uri } }))}
          busy={busy !== null}
          onAdd={(added) => setDraft((old) => ({ ...old, photos: [...old.photos, ...added.filter((a) => !old.photos.some((p) => p.uri === a.uri))] }))}
          onRemove={(uri) => setDraft((old) => ({ ...old, photos: old.photos.filter((photo) => photo.uri !== uri) }))}
        />
      </View>
      <View style={{ gap: 8 }}>
        <Label optional>Came up while exploring</Label>
        <ConceptPicker label="Came up while exploring" value={from} excludeId={existing?.id} onChange={(value) => set({ from: value })} />
      </View>
      <View style={{ gap: 8 }}>
        <Label optional>Source link</Label>
        <Field accessibilityLabel="Source link" value={url} onChangeText={(value) => set({ url: value })} placeholder="Paste a URL" keyboardType="url" autoCapitalize="none" autoCorrect={false} />
      </View>
      <View style={{ gap: 10 }}>
        <Button look="primary" title={existing ? "Add to concept" : "Save concept"} busy={busy === "save"} disabled={busy !== null} onPress={() => save("save")} />
        <Button title="Save and add another" busy={busy === "another"} disabled={busy !== null} onPress={() => save("another")} />
      </View>
    </StackScreen>
  );
}
