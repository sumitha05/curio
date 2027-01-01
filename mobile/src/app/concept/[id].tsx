import { useLocalSearchParams, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Image as ImageIcon, Link as LinkIcon, MessageCircle, Pencil, Plus, Share2, X } from "lucide-react-native";
import { Alert, Pressable, Switch, useWindowDimensions, View } from "react-native";
import { TopicKind } from "@/components/Choice";
import { ConceptPicker } from "@/components/ConceptPicker";
import { Cover } from "@/components/Dots";
import { Row } from "@/components/People";
import { HeroScreen, IconButton } from "@/components/Screen";
import { TagField } from "@/components/Tags";
import { TypeTag } from "@/components/TypeTag";
import { Timeline } from "@/components/Timeline";
import { Button, Field, Heading, Label, Loading, Notice, Title, Txt } from "@/components/ui";
import { api, type ConceptDetail, type ConceptEdit, type ConceptStatus, type Connection, type Me, messageFor, useApi } from "@/lib/api";
import { siteOf } from "@/lib/link";
import { useAskBeforeClosing } from "@/lib/ask-before-closing";
import { type SaveState, useAutoSave } from "@/lib/use-auto-save";
import { HERO } from "@/lib/open-topic";
import { shareLink } from "@/lib/share";
import { done, tick } from "@/lib/touch";
import { useAction } from "@/lib/use-action";
import { useRevision } from "@/lib/revision";
import { font, useCard, useColor } from "@/lib/theme";

// The same suggestions as the website.
const RELATIONSHIPS = ["Causes", "Influences", "Is an example of", "Is a part of", "Historically related to", "Similar to", "Contrasts with", "Led me to discover"];

export default function Concept() {
  const color = useColor();
  const { width } = useWindowDimensions();
  // The page a topic was opened from already knows these, so they show at once.
  const { id, ...known } = useLocalSearchParams<{ id: string; title?: string; image?: string; dots?: string; status?: ConceptStatus; master?: string; later?: string }>();
  const router = useRouter();
  const { data, error, reload } = useApi<ConceptDetail>(`/concepts/${id}`);
  const { data: me } = useApi<Me>("/me");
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
      <HeroScreen
        title={known.title ?? ""}
        picture={known.title ? <Cover topic={{ title: known.title, image: known.image, dots: known.dots, status: known.status ?? "unverified", isMaster: known.master === "1", exploreLater: known.later === "1" }} width={Math.round(width)} height={HERO} gap={12} atOnce /> : null}
        heading={known.title ? <Title size={44} style={{ lineHeight: 48 }}>{known.title}</Title> : null}
      >
        <Loading error={error} retry={reload} />
      </HeroScreen>
    );
  }
  const { connections, timeline, sources, usedTypes } = data;
  const { title, shortDescription, tags, status, isMaster, isPrivate = false } = { ...saved, ...change };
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
    <HeroScreen
      title={title}
      action={
        <>
          <SaveStatus state={saving} retry={flush} />
          <View style={{ borderRadius: 24, backgroundColor: `${color.bg}a6` }}>
            <IconButton label="Change header image" onPress={() => router.push({ pathname: "/cover", params: { concept: id } })}>
              <ImageIcon color={color.accent} size={21} />
            </IconButton>
          </View>
        </>
      }
      picture={<Cover topic={{ title: saved.title, image: saved.image, dots: saved.dots, status, isMaster, exploreLater: saved.exploreLater }} width={Math.round(width)} height={HERO} gap={12} atOnce />}
      heading={
        <>
          <TypeTag value={status} onChange={(value) => set({ status: value })} />
          <Field multiline submitBehavior="blurAndSubmit" accessibilityLabel="Title" placeholder="Title" value={title} onChangeText={(value) => set({ title: value.replace(/\n/g, " ") })} onBlur={() => !title.trim() && setChange((old) => ({ ...old, title: lastTitle ?? saved.title }))} style={{ ...plain, fontFamily: font.display, fontSize: 44, lineHeight: 48, letterSpacing: 0.8 }} />
        </>
      }
    >
      {error ? <Notice alert>{messageFor(error)}</Notice> : null}
      <View style={{ gap: 14 }}>
        {!saved.exploreLater && <TopicKind isMaster={isMaster} onChange={(value) => set({ isMaster: value })} />}
        <Field multiline scrollEnabled={false} accessibilityLabel="Short note" placeholder="What is it, in your own words?" value={shortDescription} onChangeText={(value) => set({ shortDescription: value })} style={{ ...plain, fontSize: 18, lineHeight: 27 }} />
        <TagField bare plain tags={tags} onChange={(value) => set({ tags: value })} />
      </View>
      {saved.exploreLater && (
        <View style={{ gap: 12 }}>
          <Txt tone="soft">This is one of your Rabbit Holes. Starting it makes it a Master topic.</Txt>
          {start.error && <Notice alert>{start.error}</Notice>}
          <Button look="primary" title="Start exploring" busy={start.busy} onPress={() => start.run(() => api(`/concepts/${id}/start`, "POST", {}).then(async () => {
            done();
            await reload();
            setChange((old) => ({ ...old, isMaster: true }));
            refreshRevision();
          }))} />
        </View>
      )}

      <View style={{ gap: 10 }}>
        <Heading
          action={
            <IconButton label="Add a note or images" onPress={() => router.push({ pathname: "/note", params: { concept: id, title: saved.title } })}>
              <Plus color={color.accent} size={24} />
            </IconButton>
          }
        >
          Notes
        </Heading>
        {timeline.length === 0 && <Txt tone="muted">Nothing written yet. Tap + to add a note or images.</Txt>}
        <Timeline conceptId={id} title={saved.title} entries={timeline} />
      </View>

      <Connections id={id} title={saved.title} connections={connections} types={[...new Set([...RELATIONSHIPS, ...usedTypes])]} onChanged={reload} />

      {sources.length > 0 && (
        <View>
          <Heading>Sources</Heading>
          {sources.map(({ id: sourceId, title, url }) => (
            <Pressable key={sourceId} accessibilityRole="link" disabled={!url} onPress={() => url && WebBrowser.openBrowserAsync(url)} style={({ pressed }) => ({ minHeight: 52, flexDirection: "row", alignItems: "center", gap: 14, opacity: pressed ? 0.6 : 1 })}>
              <LinkIcon color={color.accent} size={18} />
              <View style={{ flex: 1 }}>
                <Txt numberOfLines={2}>{title}</Txt>
                {url && siteOf(url) !== title && <Txt size={13} tone="muted">{siteOf(url)}</Txt>}
              </View>
            </Pressable>
          ))}
        </View>
      )}

      {!saved.exploreLater && (
        <View style={{ gap: 6 }}>
          <Heading>Sharing</Heading>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Txt bold size={16}>Only me</Txt>
              <Txt size={14} tone="muted">{isPrivate ? "Nobody else sees this topic." : me?.isPublic ? "Others can read this topic in your brain." : "Your whole brain is private. This keeps the topic hidden if you share it."}</Txt>
            </View>
            <Switch accessibilityLabel="Only me" value={isPrivate} onValueChange={(value) => {
              tick();
              set({ isPrivate: value });
            }} trackColor={{ false: color.chip, true: color.fill }} thumbColor="#ffffff" />
          </View>
          {me?.isPublic && !isPrivate && <Row icon={<MessageCircle color={color.accent} size={21} />} title="Likes and comments" hint="See it the way others do." onPress={() => router.push(`/shared/${id}`)} />}
          {me?.isPublic && !isPrivate && <Row icon={<Share2 color={color.accent} size={21} />} title="Share a link" onPress={() => shareLink(saved.title, `/u/${me.handle}/${id}`)} />}
        </View>
      )}

      {remove.error && <Notice alert>{remove.error}</Notice>}
      <Button look="quiet" title="Delete concept" busy={remove.busy} onPress={confirmDelete} />
    </HeroScreen>
  );
}

/** Text that is written straight onto the page. */
const plain = { minHeight: 0, borderWidth: 0, backgroundColor: "transparent", paddingHorizontal: 0, paddingVertical: 0 } as const;

/** What this topic is joined to, each on a line from it. */
function Connections({ id, title, connections, types, onChanged }: { id: string; title: string; connections: Connection[]; types: string[]; onChanged: () => Promise<void> }) {
  const color = useColor();
  const [adding, setAdding] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Heading
        action={
          <IconButton label={adding ? "Close" : "Connect to another concept"} onPress={() => setAdding(!adding)}>
            {adding ? <X color={color.accent} size={22} /> : <Plus color={color.accent} size={24} />}
          </IconButton>
        }
      >
        Connections
      </Heading>
      {adding && <NewConnection id={id} title={title} types={types} onAdded={async () => { setAdding(false); await onChanged(); }} />}
      {!adding && connections.length === 0 && <Txt tone="muted">Not connected to anything yet. Tap + to join it to another concept.</Txt>}
      <View>
        {connections.map((connection, i) => (
          <ConnectionRow key={connection.id} connection={connection} first={i === 0} last={i === connections.length - 1} onChanged={onChanged} />
        ))}
      </View>
    </View>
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

function ConnectionRow({ connection, first, last, onChanged }: { connection: Connection; first: boolean; last: boolean; onChanged: () => Promise<void> }) {
  const color = useColor();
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
    <View style={{ paddingLeft: 26 }}>
      <View pointerEvents="none" style={{ position: "absolute", left: 5, top: first ? 27 : 0, bottom: last ? undefined : 0, height: last ? 27 : undefined, width: 1.5, backgroundColor: color.line }} />
      <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 21, width: 12, height: 12, borderRadius: 6, backgroundColor: color.accent, boxShadow: `0 0 10px ${color.accent}80` }} />
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <Pressable accessibilityRole="button" onPress={() => router.push(`/concept/${connection.otherId}`)} style={({ pressed }) => ({ flex: 1, gap: 1, minHeight: 58, justifyContent: "center", paddingVertical: 8, opacity: pressed ? 0.6 : 1 })}>
          <Txt size={13} tone="muted">{connection.outgoing ? `${connection.type} →` : `← ${connection.type}`}</Txt>
          <Txt bold size={16}>{connection.otherTitle}</Txt>
          {connection.explanation !== "" && <Txt size={14} tone="muted">{connection.explanation}</Txt>}
        </Pressable>
        <IconButton label={`${editing ? "Close" : "Edit"} connection to ${connection.otherTitle}`} onPress={() => setEditing(!editing)}>
          {editing ? <X color={color.muted} size={18} /> : <Pencil color={color.muted} size={16} />}
        </IconButton>
      </View>
      {editing && (
        <View style={{ gap: 10, paddingBottom: 14 }}>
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
  const [type, setType] = useState("");
  const [target, setTarget] = useState<{ id: string; title: string } | null>(null);
  const [explanation, setExplanation] = useState("");
  const { busy, error, run } = useAction();

  async function add() {
    const added = await run(() => api(`/concepts/${id}/connections`, "POST", { targetId: target?.id, relationshipType: type, explanation }));
    if (!added) return;
    done();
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
      <Button look="primary" title="Connect" busy={busy} disabled={!target || !type.trim()} onPress={add} />
    </View>
  );
}
