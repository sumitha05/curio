import { useLocalSearchParams, useRouter } from "expo-router";
import { clearSharedPayloads, getSharedPayloads } from "expo-sharing";
import { useRef, useState } from "react";
import { type ScrollViewInstance, type TextInputInstance, View } from "react-native";
import { TopicKind } from "@/components/Choice";
import { ConceptPicker, MatchList, Picked, useMatches } from "@/components/ConceptPicker";
import { StackScreen } from "@/components/Screen";
import { Button, Field, Label, Notice, Txt } from "@/components/ui";
import { api, type ConceptMatch, messageFor, type Saved } from "@/lib/api";

/** Splits text shared from another app into a link and the words around it. */
function readShared() {
  const text = getSharedPayloads()
    .map((payload) => payload.value)
    .join("\n")
    .trim();
  const url = text.match(/https?:\/\/\S+/)?.[0] ?? "";
  const words = text.replace(url, "").trim().replace(/^["“]([\s\S]*)["”]$/, "$1");
  const short = words.length <= 80 && !words.includes("\n");
  return { url, title: short ? words : "", note: short ? "" : words };
}

type Draft = { title: string; note: string; url: string; isMaster: boolean; existing: ConceptMatch | null; from: { id: string; title: string } | null };

export default function Capture() {
  const { shared } = useLocalSearchParams<{ shared?: string }>();
  // Sharing again while this screen is open starts a fresh form.
  return <CaptureForm key={shared ?? "new"} />;
}

function CaptureForm() {
  const router = useRouter();
  const params = useLocalSearchParams<{ from?: string; fromTitle?: string; shared?: string }>();
  const [draft, setDraft] = useState<Draft>(() => {
    const share = params.shared ? readShared() : null;
    return {
      title: share?.title ?? "",
      note: share?.note ?? "",
      url: share?.url ?? "",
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
  const { title, note, url, isMaster, existing, from } = draft;
  const set = (change: Partial<Draft>) => setDraft((old) => ({ ...old, ...change }));
  const matches = useMatches(existing ? "" : title);

  async function save(then: "save" | "another") {
    const link = url.trim();
    if (!existing && !title.trim()) {
      setMessage({ text: "Add what you found first.", alert: true });
      scrollRef.current?.scrollTo({ y: 0 });
      return titleRef.current?.focus();
    }
    if (link && !/^https?:\/\/\S+\.\S+$/i.test(link)) {
      setMessage({ text: "That source link doesn’t look right. It should start with https://", alert: true });
      return scrollRef.current?.scrollTo({ y: 0 });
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
      if (then === "save") return router.replace(`/concept/${saved.id}`);
      const nextFrom = saved.nextFromId === saved.id ? { id: saved.id, title: saved.title } : saved.nextFromId ? from : null;
      setDraft({ title: "", note: "", url: "", isMaster: false, existing: null, from: nextFrom });
      setMessage({ text: `${saved.existed ? "Added to" : "Saved"} “${saved.title}”. What’s next?` });
      titleRef.current?.focus();
    } catch (error) {
      setMessage({ text: messageFor(error), alert: true });
    } finally {
      setBusy(null);
    }
    scrollRef.current?.scrollTo({ y: 0 });
  }

  return (
    <StackScreen title="Quick Capture" close ref={scrollRef}>
      {message && <Notice alert={message.alert}>{message.text}</Notice>}
      {existing ? (
        <View style={{ gap: 8 }}>
          <Txt bold>Adding to a concept you already have</Txt>
          <Picked large title={existing.title} onChange={() => set({ existing: null, title: "" })} />
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          <Txt bold>What did you find?</Txt>
          <Field ref={titleRef} large autoFocus accessibilityLabel="What did you find?" value={title} onChangeText={(value) => set({ title: value })} />
          {matches && matches.length > 0 ? (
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
