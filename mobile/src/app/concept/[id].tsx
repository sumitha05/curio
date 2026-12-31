import { useLocalSearchParams, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Alert, Pressable, View } from "react-native";
import { Choice, TopicKind } from "@/components/Choice";
import { ConceptPicker } from "@/components/ConceptPicker";
import { Photos } from "@/components/Photos";
import { StackScreen } from "@/components/Screen";
import { Button, Empty, Eyebrow, Field, Label, Loading, Notice, Txt } from "@/components/ui";
import { api, type ConceptDetail, type ConceptEdit, type ConceptStatus, type Connection, imageSource, messageFor, useApi } from "@/lib/api";
import { type Photo, uploadPhoto } from "@/lib/photos";
import { useCard, useColor } from "@/lib/theme";

const STATUSES: { value: ConceptStatus; label: string }[] = [
  { value: "unverified", label: "Unverified" },
  { value: "verified", label: "Verified" },
  { value: "proposed", label: "Proposed" },
  { value: "personal", label: "Personal view" },
];

// The same suggestions as the website.
const RELATIONSHIPS = ["Causes", "Influences", "Is an example of", "Is a part of", "Historically related to", "Similar to", "Contrasts with", "Led me to discover"];

/** Runs one request at a time and keeps what went wrong. */
function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      return true;
    } catch (e) {
      setError(messageFor(e));
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, run };
}

export default function Concept() {
  const card = useCard();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data, error, reload } = useApi<ConceptDetail>(`/concepts/${id}`);
  const remove = useAction();
  const photos = useAction();

  if (!data) {
    return (
      <StackScreen title="Concept">
        <Loading error={error} retry={reload} />
      </StackScreen>
    );
  }
  const { concept, connections, images = [], sources, usedTypes } = data; // an older site doesn't send images

  const addPhotos = (added: Photo[]) =>
    photos.run(async () => {
      try {
        for (const photo of added) await uploadPhoto(id, photo);
      } finally {
        await reload(); // show the ones that made it
      }
    });

  function confirmRemovePhoto(imageId: string) {
    Alert.alert("Remove this image?", undefined, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => photos.run(() => api(`/images/${imageId}`, "DELETE").then(reload)) },
    ]);
  }

  function confirmDelete() {
    Alert.alert(`Delete “${concept.title}”?`, "Its connections are deleted too. This can’t be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          if (await remove.run(() => api(`/concepts/${id}`, "DELETE"))) {
            if (router.canGoBack()) router.back();
            else router.replace("/concepts");
          }
        },
      },
    ]);
  }

  return (
    <StackScreen title={concept.title}>
      {error ? <Notice alert>{messageFor(error)}</Notice> : null}
      {/* The key restarts the form only when the saved concept itself changes, so edits in progress are kept. */}
      <ConceptForm key={JSON.stringify(concept)} id={id} saved={concept} onSaved={reload} />

      <View style={{ gap: 10 }}>
        <Eyebrow>Images</Eyebrow>
        {photos.error && <Notice alert>{photos.error}</Notice>}
        {photos.busy && <Txt tone="muted">Working…</Txt>}
        <Photos items={images.map((image) => ({ key: image.id, source: imageSource(image.id) }))} busy={photos.busy} onAdd={addPhotos} onRemove={confirmRemovePhoto} />
      </View>

      <View style={{ gap: 10 }}>
        <Eyebrow>Connections</Eyebrow>
        {connections.length === 0 && <Empty>Not connected to anything yet.</Empty>}
        {connections.map((connection) => (
          <ConnectionCard key={connection.id} connection={connection} onChanged={reload} />
        ))}
        <NewConnection id={id} title={concept.title} types={[...new Set([...RELATIONSHIPS, ...usedTypes])]} onAdded={reload} />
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

function ConceptForm({ id, saved, onSaved }: { id: string; saved: ConceptEdit; onSaved: () => Promise<void> }) {
  const [draft, setDraft] = useState<ConceptEdit>({
    title: saved.title,
    shortDescription: saved.shortDescription,
    detailedNotes: saved.detailedNotes,
    status: saved.status,
    isMaster: saved.isMaster,
  });
  const { busy, error, run } = useAction();
  const set = (change: Partial<ConceptEdit>) => setDraft((old) => ({ ...old, ...change }));
  const changed = (Object.keys(draft) as (keyof ConceptEdit)[]).some((key) => draft[key] !== saved[key]);

  return (
    <View style={{ gap: 18 }}>
      <View style={{ gap: 8 }}>
        <Label>Title</Label>
        <Field large accessibilityLabel="Title" value={draft.title} onChangeText={(title) => set({ title })} />
      </View>
      <View style={{ gap: 8 }}>
        <Label optional>Short note</Label>
        <Field multiline accessibilityLabel="Short note" placeholder="What is it, in your own words?" value={draft.shortDescription} onChangeText={(shortDescription) => set({ shortDescription })} />
      </View>
      <View style={{ gap: 8 }}>
        <Label optional>Detailed notes</Label>
        <Field multiline accessibilityLabel="Detailed notes" value={draft.detailedNotes} onChangeText={(detailedNotes) => set({ detailedNotes })} style={{ minHeight: 130 }} />
      </View>
      <View style={{ gap: 18 }}>
        <TopicKind isMaster={draft.isMaster} onChange={(isMaster) => set({ isMaster })} />
        <Choice label="How sure is this?" options={STATUSES} value={draft.status} onChange={(status) => set({ status })} />
      </View>
      {error && <Notice alert>{error}</Notice>}
      <Button
        look={changed ? "primary" : "secondary"}
        title={changed ? "Save changes" : "Saved"}
        disabled={!changed}
        busy={busy}
        onPress={() =>
          run(async () => {
            await api(`/concepts/${id}`, "PATCH", draft);
            await onSaved();
          })
        }
      />
    </View>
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
  if (!open) return <Button look="outline" title="Connect to another concept" onPress={() => setOpen(true)} />;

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
            <Pressable key={option} accessibilityRole="button" accessibilityState={{ selected: option === type }} onPress={() => setType(option)} hitSlop={4} style={{ minHeight: 40, justifyContent: "center", borderRadius: 20, paddingHorizontal: 14, backgroundColor: option === type ? color.fill : color.raised }}>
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
      <Button look="outline" title="Connect" busy={busy} disabled={!target || !type.trim()} onPress={add} />
      <Button look="quiet" title="Cancel" disabled={busy} onPress={() => setOpen(false)} />
    </View>
  );
}
