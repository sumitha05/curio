import { useLocalSearchParams, useRouter } from "expo-router";
import { ChevronLeft, Trash2 } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { Alert, KeyboardAvoidingView, View } from "react-native";
import { EnrichedTextInput, type EnrichedTextInputInstance, type OnChangeStateEvent } from "react-native-enriched-html";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NoteToolbar } from "@/components/NoteToolbar";
import { PhotoGrid, usePhotoPicker } from "@/components/Photos";
import { asDocument, useNoteLook } from "@/components/RichText";
import { IconButton, StackScreen } from "@/components/Screen";
import { VoiceBar } from "@/components/VoiceBar";
import { Button, Loading, Notice, Title } from "@/components/ui";
import { api, type ConceptDetail, type Entry, imageSource, useApi } from "@/lib/api";
import { useAskBeforeClosing } from "@/lib/ask-before-closing";
import { MAX_IMAGES, type Photo, uploadPhoto } from "@/lib/photos";
import { useColor } from "@/lib/theme";
import { useAction } from "@/lib/use-action";
import { useVoice } from "@/lib/voice";

type Params = { concept: string; title?: string; note?: string };

/** Writes a new note on a topic's timeline, or changes one. */
export default function Note() {
  const params = useLocalSearchParams<Params>();
  return params.note ? <SavedNote {...params} /> : <Editor {...params} />;
}

function SavedNote(params: Params) {
  const { data, error, reload } = useApi<ConceptDetail>(`/concepts/${params.concept}`);
  const entry = data?.timeline.find((other) => other.id === params.note);
  if (entry) return <Editor {...params} entry={entry} />;
  return <StackScreen title="Note">{data ? <Notice alert>This note no longer exists.</Notice> : <Loading error={error} retry={reload} />}</StackScreen>;
}

/** A note with a paragraph of plain words at its end. */
const withWords = (html: string, words: string) => `${wordsIn(html) ? html.replace(/<\/?html>/g, "").trim() : ""}<p>${words.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</p>`;

/** The words in a note, to tell whether anything was typed. */
const wordsIn = (html: string) => html.replace(/<[^>]*>/g, "").trim();

function Editor({ concept, title, entry: initial }: Params & { entry?: Entry }) {
  const color = useColor();
  const look = useNoteLook();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [entry] = useState(initial); // what it was when this opened, even if the topic loads again
  const editor = useRef<EnrichedTextInputInstance>(null);
  const selection = useRef({ start: 0, end: 0, text: "" });
  const saved = useRef(entry?.id ?? null); // so trying again after a failed image doesn't add the note twice
  const firstText = useRef(entry ? null : "");
  const [state, setState] = useState<OnChangeStateEvent | null>(null);
  const [typed, setTyped] = useState(false);
  const [formatted, setFormatted] = useState(false);
  // Ticking a box changes neither the words nor goes through the toolbar, so notes with boxes are compared whole.
  const hasBoxes = !!entry?.html.includes('data-type="checkbox"');
  const firstHtml = useRef<string | null>(null);
  const [ticked, setTicked] = useState(false);
  useEffect(() => {
    if (hasBoxes) editor.current?.getHTML().then((html) => (firstHtml.current ??= html)).catch(() => {});
  }, [hasBoxes]);
  const [kept, setKept] = useState(entry?.images ?? []);
  const [added, setAdded] = useState<Photo[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const save = useAction();
  const picker = usePhotoPicker(MAX_IMAGES - kept.length - added.length, (photos) => setAdded((old) => [...old, ...photos.filter((photo) => !old.some((other) => other.uri === photo.uri))]));
  const voice = useVoice({
    onEnd: async (words) => {
      if (!words) return;
      const html = (await editor.current?.getHTML()) ?? "";
      editor.current?.setValue(asDocument(withWords(html, words)));
    },
  });
  const unsaved = (voice.on && voice.words !== "") || typed || ticked || (formatted && !!entry) || added.length > 0 || kept.length !== (entry?.images.length ?? 0);
  const allowClose = useAskBeforeClosing(unsaved, "Close without saving?", "What you’ve written here will be lost.");

  function close() {
    allowClose();
    router.back();
  }

  async function done() {
    const spoken = voice.cancel();
    const before = (await editor.current?.getHTML()) ?? "";
    const html = spoken ? withWords(before, spoken) : before;
    if (spoken) editor.current?.setValue(asDocument(html)); // in case it can’t be saved
    const empty = !wordsIn(html);
    if (empty && kept.length + added.length === 0) return setProblem("Write something or add an image first.");
    setProblem(null);
    const ok = await save.run(async () => {
      const body = { html: empty ? "" : html };
      if (saved.current) await api(`/notes/${saved.current}`, "PATCH", body);
      else saved.current = (await api<{ id: string }>(`/concepts/${concept}/notes`, "POST", body)).id;
      for (const photo of added) {
        await uploadPhoto(concept, photo, saved.current);
        setAdded((old) => old.filter((other) => other !== photo));
      }
      for (const id of entry?.images ?? []) if (!kept.includes(id)) await api(`/images/${id}`, "DELETE");
    });
    if (ok) close();
  }

  function confirmDelete() {
    Alert.alert("Delete this note?", entry?.images.length ? "Its images are deleted too. This can’t be undone." : "This can’t be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          if (await save.run(() => api(`/notes/${entry?.id}`, "DELETE"))) close();
        },
      },
    ]);
  }

  const problems = problem ?? save.error ?? picker.problem ?? voice.problem;
  const photos = [
    ...kept.map((id) => ({ key: id, source: imageSource(id) })),
    ...added.map((photo) => ({ key: photo.uri, source: { uri: photo.uri } })),
  ];
  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={-insets.bottom} style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingLeft: 8, paddingRight: 12, paddingVertical: 4 }}>
        <IconButton label="Back" onPress={() => router.back()}>
          <ChevronLeft color={color.accent} size={28} />
        </IconButton>
        <Title size={22} numberOfLines={1} style={{ flex: 1 }}>{title || "Note"}</Title>
        {entry && (
          <IconButton label="Delete note" onPress={confirmDelete}>
            <Trash2 color={color.muted} size={20} />
          </IconButton>
        )}
        <Button look="primary" title="Done" busy={save.busy} onPress={done} style={{ minHeight: 44 }} />
      </View>
      {problems && (
        <View style={{ paddingHorizontal: 20, paddingVertical: 8 }}>
          <Notice alert>{problems}</Notice>
        </View>
      )}
      <EnrichedTextInput
        ref={editor}
        autoFocus={!entry}
        accessibilityLabel="Note"
        placeholder="Write something…"
        placeholderTextColor={color.muted}
        cursorColor={color.accent}
        selectionColor={color.chip}
        defaultValue={entry?.html ? asDocument(entry.html) : ""}
        htmlStyle={look.html}
        style={{ ...look.text, flex: 1, marginHorizontal: 20, marginTop: 8 }}
        onChangeState={({ nativeEvent }) => setState(nativeEvent)}
        onChangeSelection={({ nativeEvent: { start, end, text } }) => {
          selection.current = { start, end, text };
        }}
        onChangeHtml={
          hasBoxes
            ? ({ nativeEvent: { value } }) => {
                firstHtml.current ??= value;
                setTicked(value !== firstHtml.current);
              }
            : undefined
        }
        onChangeText={({ nativeEvent: { value } }) => {
          firstText.current ??= value; // a saved note reports its own words once
          setTyped(value.trim() !== firstText.current.trim());
        }}
      />
      {photos.length > 0 && (
        <View style={{ paddingHorizontal: 20, paddingVertical: 12 }}>
          <PhotoGrid
            items={photos}
            busy={save.busy}
            onRemove={(key) => {
              setKept(kept.filter((id) => id !== key));
              setAdded(added.filter((photo) => photo.uri !== key));
            }}
          />
        </View>
      )}
      {voice.on && (
        <View style={{ paddingHorizontal: 20, paddingVertical: 12 }}>
          <VoiceBar voice={voice} showWords />
        </View>
      )}
      <NoteToolbar editor={editor} state={state} selection={selection} onPhoto={picker.add} onSpeak={voice.on ? voice.stop : voice.start} speaking={voice.on} onUse={() => setFormatted(true)} />
      <View style={{ height: insets.bottom, backgroundColor: color.bar }} />
    </KeyboardAvoidingView>
  );
}
