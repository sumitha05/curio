import { useLocalSearchParams, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Alert, Pressable, View } from "react-native";
import { TopicKind } from "@/components/Choice";
import { ConceptPicker } from "@/components/ConceptPicker";
import { StackScreen } from "@/components/Screen";
import { TagField } from "@/components/Tags";
import { TypeTag } from "@/components/TypeTag";
import { Timeline } from "@/components/Timeline";
import { Button, Empty, Eyebrow, Field, Label, Loading, Notice, Txt } from "@/components/ui";
import { api, type ConceptDetail, type ConceptEdit, type Connection, messageFor, useApi } from "@/lib/api";
import { useAskBeforeClosing } from "@/lib/ask-before-closing";
import { type SaveState, useAutoSave } from "@/lib/use-auto-save";
import { useAction } from "@/lib/use-action";
import { useRevision } from "@/lib/revision";
import { font, useCard, useColor } from "@/lib/theme";

// The same suggestions as the website.
const RELATIONSHIPS = ["Causes", "Influences", "Is an example of", "Is a part of", "Historically related to", "Similar to", "Contrasts with", "Led me to discover"];

export default function Concept() {
  const card = useCard();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data, error, reload } = useApi<ConceptDetail>(`/concepts/${id}`);
  const { refresh: refreshRevision } = useRevision();
  const [change, setChange] = useState<Partial<ConceptEdit>>({}); // what was changed here, on top of what was loaded
  const { state: saving, queue, flush } = useAutoSave<Partial<ConceptEdit>>(async (next) => {
    await api(`/concepts/${id}`, "PATCH", next);
    if ("isMaster" in next || "title" in next) refreshRevision(); // reminders are about Master topics, by name
  });
  const [lastTitle, setLastTitle] = useState<string | null>(null);
  const [gone, setGone] = useState(false);
  const remove = useAction();
  const start = useAction();
  const allowClose = useAskBeforeClosing(saving === "failed" && !gone, "Close without saving?", "Your last changes couldn’t be saved.");
  const saved = data?.concept;

  if (!data || !saved) {
    return (
      <StackScreen title="Concept">
        <Loading error={error} retry={reload} />
      </StackScreen>
    );
  }
  const { connections, timeline, sources, usedTypes } = data;
  const { title, shortDescription, tags, status, isMaster } = { ...saved, ...change };
  /** Shows a change, and saves it a moment later. */
  function set(next: Partial<ConceptEdit>) {
    setChange((old) => ({ ...old, ...next }));
    if (next.title !== undefined) {
      if (!next.title.trim()) return; // a topic keeps its last name until it has a new one
      setLastTitle(next.title);
    }
    queue(next);
  }

  function confirmDelete() {
    Alert.alert(`Delete “${saved?.title}”?`, "Its notes, images and connections are deleted too. This can’t be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          if (await remove.run(() => api(`/concepts/${id}`, "DELETE"))) {
            refreshRevision();
            setGone(true);
            allowClose();
            if (router.canGoBack()) router.back();
            else router.replace("/concepts");
          }
        },
      },
    ]);
  }

  return (
    <StackScreen title="" action={<SaveStatus state={saving} retry={flush} />}>
      {error ? <Notice alert>{messageFor(error)}</Notice> : null}
      {!saved.exploreLater && <TopicKind isMaster={isMaster} onChange={(value) => set({ isMaster: value })} />}
      <View style={{ gap: 10 }}>
        <TypeTag value={status} onChange={(value) => set({ status: value })} />
        <Field multiline submitBehavior="blurAndSubmit" accessibilityLabel="Title" placeholder="Title" value={title} onChangeText={(value) => set({ title: value.replace(/\n/g, " ") })} onBlur={() => !title.trim() && setChange((old) => ({ ...old, title: lastTitle ?? saved.title }))} style={{ minHeight: 0, borderWidth: 0, backgroundColor: "transparent", paddingHorizontal: 0, paddingVertical: 0, fontFamily: font.display, fontSize: 38, lineHeight: 44, letterSpacing: 0.8 }} />
        <Field multiline accessibilityLabel="Short note" placeholder="What is it, in your own words?" value={shortDescription} onChangeText={(value) => set({ shortDescription: value })} />
        <TagField bare tags={tags} onChange={(value) => set({ tags: value })} />
      </View>
      {saved.exploreLater && (
        <View style={{ ...card, gap: 12, padding: 18 }}>
          <Txt tone="soft">This is one of your Rabbit Holes. Starting it makes it a Master topic.</Txt>
          {start.error && <Notice alert>{start.error}</Notice>}
          <Button look="primary" title="Start exploring" busy={start.busy} onPress={() => start.run(() => api(`/concepts/${id}/start`, "POST", {}).then(async () => {
            await reload();
            setChange((old) => ({ ...old, isMaster: true }));
            refreshRevision();
          }))} />
        </View>
      )}

      <View style={{ gap: 12 }}>
        <Eyebrow>Notes</Eyebrow>
        <Timeline conceptId={id} title={saved.title} entries={timeline} />
      </View>

      <View style={{ gap: 10 }}>
        <Eyebrow>Connections</Eyebrow>
        {connections.length === 0 && <Empty>Not connected to anything yet.</Empty>}
        {connections.map((connection) => (
          <ConnectionCard key={connection.id} connection={connection} onChanged={reload} />
        ))}
        <NewConnection id={id} title={saved.title} types={[...new Set([...RELATIONSHIPS, ...usedTypes])]} onAdded={reload} />
      </View>

      <View style={{ gap: 10 }}>
        <Eyebrow>Sources</Eyebrow>
        {sources.length === 0 && <Empty>No sources linked yet.</Empty>}
        {sources.map(({ id: sourceId, title, url }) => (
          <Pressable key={sourceId} accessibilityRole="link" disabled={!url} onPress={() => url && WebBrowser.openBrowserAsync(url)} style={{ minHeight: 48, justifyContent: "center", ...card, padding: 14 }}>
            <Txt style={url ? { textDecorationLine: "underline" } : undefined}>{title}</Txt>
          </Pressable>
        ))}
      </View>

      {remove.error && <Notice alert>{remove.error}</Notice>}
      <Button look="quiet" title="Delete concept" busy={remove.busy} onPress={confirmDelete} />
    </StackScreen>
  );
}

/** Changes save by themselves. This only says how that is going. */
function SaveStatus({ state, retry }: { state: SaveState; retry: () => void }) {
  if (state === "failed") return <Button look="quiet" title="Not saved. Try again" onPress={retry} style={{ marginRight: 12 }} />;
  return (
    <Txt size={13} tone="muted" accessibilityLiveRegion="polite" style={{ marginRight: 14 }}>
      {state === "saving" ? "Saving…" : state === "saved" ? "Saved" : ""}
    </Txt>
  );
}

function ConnectionCard({ connection, onChanged }: { connection: Connection; onChanged: () => Promise<void> }) {
  const card = useCard();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [type, setType] = useState(connection.type);
  const [explanation, setExplanation] = useState(connection.explanation);
  const { busy, error, run } = useAction();

  const act = (method: "PATCH" | "DELETE", body?: object) =>
    run(async () => {
      await api(`/connections/${connection.id}`, method, body);
      setEditing(false);
      await onChanged();
    });

  return (
    <View style={{ ...card }}>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <Pressable accessibilityRole="button" onPress={() => router.push(`/concept/${connection.otherId}`)} style={({ pressed }) => ({ flex: 1, gap: 2, padding: 14, opacity: pressed ? 0.6 : 1 })}>
          <Txt size={12} tone="muted">{connection.outgoing ? `${connection.type} →` : `← ${connection.type}`}</Txt>
          <Txt bold>{connection.otherTitle}</Txt>
          {connection.explanation !== "" && <Txt size={14} tone="muted">{connection.explanation}</Txt>}
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`${editing ? "Close" : "Edit"} connection to ${connection.otherTitle}`} onPress={() => setEditing(!editing)} style={{ padding: 16 }}>
          <Txt tone="muted">{editing ? "Close" : "Edit"}</Txt>
        </Pressable>
      </View>
      {editing && (
        <View style={{ gap: 10, padding: 14, paddingTop: 0 }}>
          <Field accessibilityLabel="Relationship" value={type} onChangeText={setType} />
          <Field accessibilityLabel="Explanation" placeholder="Why are these connected? (optional)" value={explanation} onChangeText={setExplanation} />
          {error && <Notice alert>{error}</Notice>}
          <Button title="Save connection" busy={busy} disabled={!type.trim()} onPress={() => act("PATCH", { relationshipType: type, explanation })} />
          <Button look="quiet" title="Remove connection" disabled={busy} onPress={() => act("DELETE")} />
        </View>
      )}
    </View>
  );
}

function NewConnection({ id, title, types, onAdded }: { id: string; title: string; types: string[]; onAdded: () => Promise<void> }) {
  const card = useCard();
  const color = useColor();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState("");
  const [target, setTarget] = useState<{ id: string; title: string } | null>(null);
  const [explanation, setExplanation] = useState("");
  const { busy, error, run } = useAction();
  if (!open) return <Button look="tinted" title="Connect to another concept" onPress={() => setOpen(true)} />;

  async function add() {
    const added = await run(() => api(`/concepts/${id}/connections`, "POST", { targetId: target?.id, relationshipType: type, explanation }));
    if (!added) return;
    setOpen(false);
    setType("");
    setTarget(null);
    setExplanation("");
    await onAdded();
  }

  return (
    <View style={{ gap: 14, ...card, padding: 16 }}>
      <Txt bold>Connect “{title}” to…</Txt>
      <View style={{ gap: 8 }}>
        <Label>Relationship</Label>
        <Field accessibilityLabel="Relationship" placeholder="Pick one, or type your own" value={type} onChangeText={setType} />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {types.map((option) => (
            <Pressable key={option} accessibilityRole="button" accessibilityState={{ selected: option === type }} onPress={() => setType(option)} hitSlop={4} style={{ minHeight: 40, justifyContent: "center", borderRadius: 20, paddingHorizontal: 14, backgroundColor: option === type ? color.fill : color.field }}>
              <Txt size={13} tone={option === type ? "onFill" : "soft"}>{option}</Txt>
            </Pressable>
          ))}
        </View>
      </View>
      <View style={{ gap: 8 }}>
        <Label>Concept</Label>
        <ConceptPicker label="Concept" value={target} onChange={setTarget} excludeId={id} />
      </View>
      <View style={{ gap: 8 }}>
        <Label optional>Explanation</Label>
        <Field accessibilityLabel="Explanation" placeholder="Why are these connected?" value={explanation} onChangeText={setExplanation} />
      </View>
      {error && <Notice alert>{error}</Notice>}
      <Button look="tinted" title="Connect" busy={busy} disabled={!target || !type.trim()} onPress={add} />
      <Button look="quiet" title="Cancel" disabled={busy} onPress={() => setOpen(false)} />
    </View>
  );
}
