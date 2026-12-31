import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Badges, TypeBadge, useCardColor } from "@/components/Badges";
import { Button, Empty, Loading, Notice, Title, Txt } from "@/components/ui";
import { api, type Discovery, messageFor, type RabbitHole, useApi } from "@/lib/api";
import { siteOf } from "@/lib/link";
import { useRevision } from "@/lib/revision";
import { useTabBarSpace } from "@/lib/tab-bar";
import { useCard, useColor } from "@/lib/theme";

export default function Discoveries() {
  const cardColor = useCardColor();
  const color = useColor();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const { data, error, reload } = useApi<Discovery[]>("/discoveries");
  const holes = useApi<RabbitHole[]>("/rabbit-holes");
  const { revision, refresh: refreshRevision } = useRevision();
  const due = revision && revision.due > 0 ? revision.topics[0] : null;

  async function refresh() {
    setRefreshing(true);
    await Promise.all([reload(), holes.reload(), refreshRevision()]);
    setRefreshing(false);
  }

  return (
    <ScrollView
      contentContainerStyle={{ gap: 14, padding: 20, paddingTop: insets.top + 16, paddingBottom: tabBarSpace }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={color.muted} colors={[color.accent]} progressViewOffset={insets.top} />}
    >
      <View>
        <Title>Curios</Title>
        <Txt tone="muted">Your Master topics, and what each one led you to.</Txt>
      </View>
      {data && error ? <Notice alert>{messageFor(error)}</Notice> : null}
      {due && (
        <View style={{ ...card, flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: color.fill, padding: 18 }}>
          <View style={{ flex: 1 }}>
            <Txt size={13} tone="onFillSoft">{`Time to revise${revision && revision.due > 1 ? ` · ${revision.due - 1} more waiting` : ""}`}</Txt>
            <Txt bold size={18} tone="onFill">{due.title}</Txt>
          </View>
          <Button look="tinted" title="Revise" onPress={() => router.push(`/revise/${due.id}`)} />
        </View>
      )}
      {!data && <Loading error={error} retry={reload} />}
      {data && holes.data && <RabbitHoles holes={holes.data} onStarted={() => Promise.all([reload(), holes.reload(), refreshRevision()])} />}
      {data?.length === 0 && <Empty>No Master topics yet. Tap + and choose “Master topic”, or open a saved concept and change its topic type.</Empty>}
      {data?.map((master) => (
        <View key={master.id} style={{ ...card, overflow: "hidden" }}>
          <Pressable accessibilityRole="button" onPress={() => router.push(`/concept/${master.id}`)} style={{ backgroundColor: cardColor(master), paddingHorizontal: 18, paddingVertical: 14 }}>
            <Title size={26}>{master.title}</Title>
            {master.shortDescription !== "" && <Txt tone="soft">{master.shortDescription}</Txt>}
            <Badges status={master.status} tags={master.tags} />
          </Pressable>
          <View style={{ gap: 12, padding: 18 }}>
            {master.discoveries.length > 0 ? <Trail discoveries={master.discoveries} depth={0} /> : <Txt tone="muted">Nothing found from here yet.</Txt>}
            <Button look="tinted" title="Add curio" onPress={() => router.push({ pathname: "/capture", params: { from: master.id, fromTitle: master.title } })} />
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const FIRST = 4; // the rest open on request, so the Master topics stay close

/** What was saved to explore later. */
function RabbitHoles({ holes, onStarted }: { holes: RabbitHole[]; onStarted: () => Promise<unknown> }) {
  const card = useCard();
  const router = useRouter();
  const [all, setAll] = useState(false);
  const [starting, setStarting] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  async function start(id: string) {
    setStarting(id);
    setProblem(null);
    try {
      await api(`/concepts/${id}/start`, "POST", {});
      await onStarted();
    } catch (error) {
      setProblem(messageFor(error));
    } finally {
      setStarting(null);
    }
  }

  return (
    <View style={{ ...card, gap: 4, padding: 18 }}>
      <Title size={26}>Rabbit Holes</Title>
      <Txt tone="muted">{holes.length === 0 ? "Nothing waiting. To keep something for later, tap + and choose “Explore later”." : "Saved to explore later."}</Txt>
      {problem && <Notice alert>{problem}</Notice>}
      {(all ? holes : holes.slice(0, FIRST)).map((hole) => {
        const about = [hole.from && `From ${hole.from}`, hole.url && siteOf(hole.url)].filter(Boolean).join(" · ") || hole.shortDescription;
        return (
          <View key={hole.id} style={{ minHeight: 60, flexDirection: "row", alignItems: "center", gap: 12 }}>
            <Pressable accessibilityRole="button" onPress={() => router.push(`/concept/${hole.id}`)} style={({ pressed }) => ({ flex: 1, minHeight: 48, justifyContent: "center", opacity: pressed ? 0.6 : 1 })}>
              <Txt bold>{hole.title}</Txt>
              {about !== "" && <Txt size={13} tone="muted" numberOfLines={1}>{about}</Txt>}
            </Pressable>
            <Button look="tinted" style={{ paddingHorizontal: 14 }} title="Start exploring" busy={starting === hole.id} disabled={starting !== null} onPress={() => start(hole.id)} />
          </View>
        );
      })}
      {!all && holes.length > FIRST && <Button look="quiet" title={`Show ${holes.length - FIRST} more`} onPress={() => setAll(true)} />}
    </View>
  );
}

function Trail({ discoveries, depth }: { discoveries: Discovery[]; depth: number }) {
  const color = useColor();
  const router = useRouter();
  return (
    // Very deep trails stop indenting so the text keeps its room.
    <View style={{ borderLeftWidth: 1, borderLeftColor: color.line, paddingLeft: depth < 6 ? 14 : 0 }}>
      {discoveries.map((topic) => (
        <View key={topic.id}>
          <Pressable accessibilityRole="button" onPress={() => router.push(`/concept/${topic.id}`)} style={({ pressed }) => ({ minHeight: 48, flexDirection: "row", alignItems: "center", gap: 8, opacity: pressed ? 0.6 : 1 })}>
            <Txt style={{ flexShrink: 1 }}>{topic.title}</Txt>
            <TypeBadge status={topic.status} />
            {topic.isMaster && (
              <Txt size={12} tone="onFill" style={{ borderRadius: 10, overflow: "hidden", backgroundColor: color.fill, paddingHorizontal: 8, paddingVertical: 2 }}>
                Master topic
              </Txt>
            )}
          </Pressable>
          {topic.discoveries.length > 0 && <Trail discoveries={topic.discoveries} depth={depth + 1} />}
        </View>
      ))}
    </View>
  );
}
