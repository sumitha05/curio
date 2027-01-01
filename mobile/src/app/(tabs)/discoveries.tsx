import { useRouter } from "expo-router";
import { ArrowRight, Plus, RotateCcw } from "lucide-react-native";
import { memo, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TypeBadge } from "@/components/Badges";
import { Cover, DotArt } from "@/components/Dots";
import { ClockShade, IconButton } from "@/components/Screen";
import { Trail } from "@/components/Trail";
import { Empty, Heading, Loading, Notice, Title, Txt } from "@/components/ui";
import { api, type Discovery, messageFor, type RabbitHole, useApi } from "@/lib/api";
import { siteOf } from "@/lib/link";
import { useOpenTopic } from "@/lib/open-topic";
import { useRevision } from "@/lib/revision";
import { useTabBarSpace } from "@/lib/tab-bar";
import { useColor } from "@/lib/theme";
import { done, tap } from "@/lib/touch";

const EDGE = 20;
const PICTURE = 64; // a Master topic's picture, where its trail starts

export default function Discoveries() {
  const color = useColor();
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();
  const [refreshing, setRefreshing] = useState(false);
  const { data, error, reload } = useApi<Discovery[]>("/discoveries");
  const holes = useApi<RabbitHole[]>("/rabbit-holes");
  const { refresh: refreshRevision } = useRevision();

  async function refresh() {
    setRefreshing(true);
    await Promise.all([reload(), holes.reload(), refreshRevision()]);
    setRefreshing(false);
  }

  return (
    <>
      <FlatList
        initialNumToRender={6}
        maxToRenderPerBatch={4}
        windowSize={5}
        data={data ?? []}
        keyExtractor={(master) => master.id}
        contentContainerStyle={{ gap: 30, padding: EDGE, paddingTop: insets.top + 12, paddingBottom: tabBarSpace + 12 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={color.muted} colors={[color.accent]} progressViewOffset={insets.top} />}
        ListHeaderComponent={
          <View style={{ gap: 22 }}>
            <Title>Curios</Title>
            {data && error ? <Notice alert>{messageFor(error)}</Notice> : null}
            <Revise />
            {data && holes.data && <RabbitHoles holes={holes.data} onStarted={() => Promise.all([reload(), holes.reload(), refreshRevision()])} />}
            {data && data.length > 0 && <Heading>Your trails</Heading>}
          </View>
        }
        ListEmptyComponent={data ? <Empty>No trails yet. Tap + and choose “Master topic” for something you want to explore, and what it leads you to follows from it here.</Empty> : <Loading error={error} retry={reload} />}
        renderItem={({ item }) => <MasterTrail master={item} />}
      />
      <ClockShade />
    </>
  );
}

/** What is waiting to be gone back over. One topic opens at once, and more are listed first. */
function Revise() {
  const color = useColor();
  const router = useRouter();
  const { waiting } = useRevision();
  const { width } = useWindowDimensions();
  const [next, second] = waiting;
  if (!next) return null;
  const names = second && (waiting.length === 2 ? `${next.title} and ${second.title}` : `${next.title}, ${second.title} and ${waiting.length - 2} more`);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={second ? `Revise ${waiting.length} topics` : `Revise ${next.title}`}
      onPress={() => {
        tap();
        router.push(second ? "/revise" : `/revise/${next.id}`);
      }}
      style={({ pressed }) => ({ overflow: "hidden", borderRadius: 24, backgroundColor: color.fill, transform: [{ scale: pressed ? 0.98 : 1 }] })}
    >
      <View style={[StyleSheet.absoluteFill, { alignItems: "flex-end", opacity: names ? 0.16 : 0.35 }]}>
        <DotArt words={next.title} form="ripple" width={Math.round((width - 2 * EDGE) * 0.6)} height={110} gap={10} color={color.onFill} />
      </View>
      <View style={{ minHeight: 96, flexDirection: "row", alignItems: "center", gap: 14, padding: 18 }}>
        <View style={{ flex: 1 }}>
          <Txt size={14} tone="onFillSoft">Time to revise</Txt>
          <Title size={28} style={{ color: color.onFill }}>{second ? `${waiting.length} topics` : next.title}</Title>
          {names && <Txt size={14} tone="onFillSoft" numberOfLines={2}>{names}</Txt>}
        </View>
        <View style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: 22, backgroundColor: color.onFill }}>
          <RotateCcw color="#2a42aa" size={20} />
        </View>
      </View>
    </Pressable>
  );
}

/** What was saved to explore later, to swipe through. */
function RabbitHoles({ holes, onStarted }: { holes: RabbitHole[]; onStarted: () => Promise<unknown> }) {
  const [starting, setStarting] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  async function start(id: string) {
    setStarting(id);
    setProblem(null);
    try {
      await api(`/concepts/${id}/start`, "POST", {});
      done();
      await onStarted();
    } catch (error) {
      setProblem(messageFor(error));
    } finally {
      setStarting(null);
    }
  }

  return (
    <View style={{ gap: 8 }}>
      <Heading>Rabbit Holes</Heading>
      {holes.length === 0 && <Txt tone="muted">Nothing waiting. To keep something for later, tap + and choose “Explore later”.</Txt>}
      {problem && <Notice alert>{problem}</Notice>}
      {holes.length > 0 && (
        <FlatList
          horizontal
          data={holes}
          extraData={starting}
          keyExtractor={(hole) => hole.id}
          initialNumToRender={3}
          windowSize={5}
          showsHorizontalScrollIndicator={false}
          decelerationRate="fast"
          snapToInterval={HOLE + 12}
          style={{ marginHorizontal: -EDGE }}
          contentContainerStyle={{ gap: 12, paddingHorizontal: EDGE }}
          renderItem={({ item: hole }) => <Hole hole={hole} busy={starting === hole.id} disabled={starting !== null} onStart={() => start(hole.id)} />}
        />
      )}
    </View>
  );
}

const HOLE = 168;

function Hole({ hole, busy, disabled, onStart }: { hole: RabbitHole; busy: boolean; disabled: boolean; onStart: () => void }) {
  const color = useColor();
  const openTopic = useOpenTopic();
  const about = hole.from ? `From ${hole.from}` : hole.url ? siteOf(hole.url) : hole.shortDescription;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${hole.title}, Rabbit Hole`}
      onPress={() => openTopic({ ...hole, isMaster: false, exploreLater: true })}
      style={({ pressed }) => ({ width: HOLE, height: 214, overflow: "hidden", borderRadius: 24, backgroundColor: color.panel, transform: [{ scale: pressed ? 0.97 : 1 }] })}
    >
      <Cover topic={{ ...hole, isMaster: false, exploreLater: true }} width={HOLE} height={118} gap={8} />
      <View style={{ flex: 1, justifyContent: "flex-end", padding: 14, paddingRight: 54 }}>
        <Title size={22} accessibilityRole="text" numberOfLines={2}>{hole.title}</Title>
        {about !== "" && <Txt size={12} tone="muted" numberOfLines={1}>{about}</Txt>}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Start exploring ${hole.title}`} disabled={disabled} hitSlop={6} onPress={onStart} style={({ pressed }) => ({ position: "absolute", right: 10, bottom: 12, width: 42, height: 42, alignItems: "center", justifyContent: "center", borderRadius: 21, backgroundColor: color.fill, opacity: pressed || (disabled && !busy) ? 0.6 : 1 })}>
        {busy ? <ActivityIndicator color={color.onFill} /> : <ArrowRight color={color.onFill} size={20} />}
      </Pressable>
    </Pressable>
  );
}

const MasterTrail = memo(function MasterTrail({ master }: { master: Discovery }) {
  const color = useColor();
  const router = useRouter();
  const openTopic = useOpenTopic();
  const { width } = useWindowDimensions();
  const glow = master.status === "personal" ? color.personal : color.accent;
  return (
    <View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${master.title}, Master topic`} onPress={() => openTopic(master)} style={({ pressed }) => ({ flex: 1, flexDirection: "row", alignItems: "center", gap: 14, opacity: pressed ? 0.7 : 1 })}>
          <View style={{ borderRadius: PICTURE, boxShadow: `0 0 18px ${glow}59` }}>
            <View style={{ overflow: "hidden", borderRadius: PICTURE / 2, borderWidth: 2, borderColor: glow }}>
              <Cover topic={master} width={PICTURE - 4} height={PICTURE - 4} gap={6} />
            </View>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Title size={28} accessibilityRole="text" numberOfLines={2}>{master.title}</Title>
            {master.status !== "unverified" ? <View style={{ flexDirection: "row" }}><TypeBadge status={master.status} /></View> : master.shortDescription !== "" && <Txt size={14} tone="muted" numberOfLines={1}>{master.shortDescription}</Txt>}
          </View>
        </Pressable>
        <IconButton label={`Add a curio to ${master.title}`} onPress={() => router.push({ pathname: "/capture", params: { from: master.id, fromTitle: master.title } })}>
          <Plus color={color.accent} size={24} />
        </IconButton>
      </View>
      <Trail discoveries={master.discoveries} start={PICTURE / 2} width={width - 2 * EDGE} />
    </View>
  );
});
