import { FlashList } from "@shopify/flash-list";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ban, ChevronLeft, Ellipsis, Flag, Orbit, Share2 } from "lucide-react-native";
import { useRef, useState } from "react";
import { Alert, Pressable, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BottomSheet } from "@/components/BottomSheet";
import { BrainMap } from "@/components/BrainMap";
import { Choice } from "@/components/Choice";
import { ConceptCard } from "@/components/ConceptCard";
import { Feed } from "@/components/Feed";
import { Avatar, Name, type Reported, ReportSheet, Row } from "@/components/People";
import { IconButton } from "@/components/Screen";
import { TopicSheet } from "@/components/TopicSheet";
import { Empty, Loading, Notice, Txt } from "@/components/ui";
import { api, type ConceptCard as Concept, type Graph, messageFor, type Person, useApi } from "@/lib/api";
import { SYNAPSE } from "@/lib/features";
import { randomTopic } from "@/lib/random-topic";
import { shareLink } from "@/lib/share";
import { useColor } from "@/lib/theme";
import { done } from "@/lib/touch";
import { useAction } from "@/lib/use-action";

type Visited = { person: Person & { bio: string; likes: number; followers: number; following: boolean; mine: boolean }; graph: Graph; topics: Concept[] };
const GAP = 12;
const EDGE = 20;

/** Someone else's brain: to turn and explore like your own, or as a list. */
export default function Visit() {
  const color = useColor();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { handle } = useLocalSearchParams<{ handle: string }>();
  const { data, error, reload } = useApi<Visited>(`/people/${encodeURIComponent(handle)}`);
  const [view, setView] = useState<"brain" | "topics" | "posts">("brain");
  const [selection, setSelection] = useState<{ id: string } | null>(null);
  const [covered, setCovered] = useState(0);
  const [menu, setMenu] = useState(false);
  const [reported, setReported] = useState<Reported | null>(null);
  const block = useAction();
  const follow = useAction();
  const [justFollowed, setJustFollowed] = useState(false);
  const lastRandom = useRef<string | null>(null);
  const leave = () => (router.canGoBack() ? router.back() : router.replace("/people"));
  const select = (id: string | null) => setSelection(id ? { id } : null);

  const toggleFollow = () =>
    follow.run(async () => {
      const on = !data?.person.following;
      await api(`/people/${handle}/follow`, on ? "POST" : "DELETE", on ? {} : undefined);
      setJustFollowed(on);
      if (on) done();
      await reload();
    });

  function openRandom() {
    lastRandom.current = randomTopic(data?.graph.concepts ?? [], lastRandom.current);
    if (lastRandom.current) select(lastRandom.current);
  }

  function confirmBlock() {
    setMenu(false);
    Alert.alert(`Block ${data?.person.name}?`, "You won’t see each other’s brain or comments any more. They aren’t told. You can undo this from your profile.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Block",
        style: "destructive",
        onPress: async () => {
          if (await block.run(() => api(`/people/${handle}/block`, "POST", {}))) leave();
        },
      },
    ]);
  }

  const person = data?.person;
  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <View style={{ zIndex: 1, gap: 12, paddingBottom: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 8, paddingVertical: 4 }}>
          <IconButton label="Back" onPress={leave}>
            <ChevronLeft color={color.accent} size={28} />
          </IconButton>
          {person && (
            <>
              <Avatar person={person} size={42} />
              <View style={{ flex: 1 }}>
                <Name person={person} size={18} />
                <Txt size={13} tone="muted" numberOfLines={1}>{`@${person.handle}`}</Txt>
              </View>
              <IconButton label="Share this brain" onPress={() => shareLink(`${person.name}’s brain on Curio`, `/u/${person.handle}`)}>
                <Share2 color={color.accent} size={21} />
              </IconButton>
              {!person.mine && (
                <IconButton label="More" onPress={() => setMenu(true)}>
                  <Ellipsis color={color.accent} size={23} />
                </IconButton>
              )}
            </>
          )}
        </View>
        {data && person && (
          <View style={{ gap: 12, paddingHorizontal: EDGE }}>
            {person.mine && <Notice>This is how others see your brain.</Notice>}
            {person.bio !== "" && <Txt tone="soft">{person.bio}</Txt>}
            {!person.mine && (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
                <Pressable accessibilityRole="button" accessibilityLabel={person.following ? "In your orbit. Stop following" : "Follow this brain"} accessibilityState={{ selected: person.following, busy: follow.busy }} disabled={follow.busy} onPress={toggleFollow} style={({ pressed }) => ({ minHeight: 46, flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 23, paddingHorizontal: 18, backgroundColor: person.following ? color.tint : color.fill, opacity: pressed || follow.busy ? 0.7 : 1 })}>
                  <Orbit color={person.following ? color.accent : color.onFill} size={19} />
                  <Txt bold tone={person.following ? "accent" : "onFill"}>{person.following ? "In your orbit" : "Follow"}</Txt>
                </Pressable>
                <Txt size={13} tone="muted" accessibilityLiveRegion="polite" style={{ flex: 1 }}>{justFollowed ? "It circles your brain now, and glows when there’s something new." : person.followers === 0 ? "Follow to have it circle your brain." : person.followers === 1 ? "1 follower" : `${person.followers} followers`}</Txt>
              </View>
            )}
            {follow.error && <Notice alert>{follow.error}</Notice>}
            {block.error || error ? <Notice alert>{block.error ?? messageFor(error)}</Notice> : null}
            <Choice
              bare
              label="Show"
              value={view}
              onChange={setView}
              options={[
                { value: "brain", label: "Brain" },
                { value: "topics", label: data.topics.length === 1 ? "1 topic" : `${data.topics.length} topics` },
                ...(SYNAPSE ? [{ value: "posts" as const, label: "Posts" }] : []),
              ]}
            />
          </View>
        )}
      </View>
      {!data && (
        <View style={{ padding: EDGE }}>
          <Loading error={error} retry={reload} />
        </View>
      )}
      {data && view === "posts" && <Feed query={`by=${handle}`} bottom={insets.bottom + 20} empty={<Empty>{`${person?.mine ? "You haven’t" : `${person?.name} hasn’t`} posted any notes in Synapse yet.`}</Empty>} />}
      {data?.topics.length === 0 && view !== "posts" && <Empty>{`${person?.name} hasn’t shared any topics yet.`}</Empty>}
      {data && data.topics.length > 0 && view === "brain" && (
        <>
          <BrainMap graph={data.graph} selection={selection} covered={covered} space={insets.bottom} onSelect={select} onBrainTap={openRandom} />
          <TopicSheet visiting graph={data.graph} selected={data.graph.concepts.find((topic) => topic.id === selection?.id)} onGo={select} onStarted={reload} onClose={() => setSelection(null)} onHeight={setCovered} />
        </>
      )}
      {data && data.topics.length > 0 && view === "topics" && (
        <FlashList
          masonry
          numColumns={2}
          optimizeItemArrangement
          data={data.topics}
          keyExtractor={(topic) => topic.id}
          getItemType={(topic) => (topic.image ? "picture" : "dots")}
          contentContainerStyle={{ paddingHorizontal: EDGE - GAP / 2, paddingBottom: insets.bottom + 20 }}
          renderItem={({ item }) => (
            <View style={{ padding: GAP / 2 }}>
              <ConceptCard shared topic={item} width={Math.floor((width - 2 * EDGE - GAP) / 2)} />
            </View>
          )}
        />
      )}
      <BottomSheet open={menu} label="More" onClose={() => setMenu(false)}>
        <View>
          <Row icon={<Flag color={color.accent} size={21} />} title="Report" onPress={() => {
            setMenu(false);
            setReported({ kind: "person", target: handle });
          }} />
          <Row icon={<Ban color={color.accent} size={21} />} title="Block" hint="You won’t see each other any more." onPress={confirmBlock} />
        </View>
      </BottomSheet>
      <ReportSheet about={reported} onClose={() => setReported(null)} />
    </View>
  );
}
