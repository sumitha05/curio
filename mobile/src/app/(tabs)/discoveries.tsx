import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Empty, Loading, Notice, Title, Txt } from "@/components/ui";
import { type Discovery, messageFor, useApi } from "@/lib/api";
import { useTabBarSpace } from "@/lib/tab-bar";
import { useCard, useColor } from "@/lib/theme";

export default function Discoveries() {
  const color = useColor();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const { data, error, reload } = useApi<Discovery[]>("/discoveries");

  async function refresh() {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  }

  return (
    <ScrollView
      contentContainerStyle={{ gap: 14, padding: 20, paddingTop: insets.top + 16, paddingBottom: tabBarSpace }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={color.muted} colors={[color.accent]} progressViewOffset={insets.top} />}
    >
      <View>
        <Title>Discoveries</Title>
        <Txt tone="muted">Your Master topics, and what each one led you to.</Txt>
      </View>
      {data && error ? <Notice alert>{messageFor(error)}</Notice> : null}
      {!data && <Loading error={error} retry={reload} />}
      {data?.length === 0 && <Empty>No Master topics yet. Tap + and choose “Master topic”, or open a saved concept and change its topic type.</Empty>}
      {data?.map((master) => (
        <View key={master.id} style={{ ...card, overflow: "hidden" }}>
          <Pressable accessibilityRole="button" onPress={() => router.push(`/concept/${master.id}`)} style={{ backgroundColor: color.fill, paddingHorizontal: 18, paddingVertical: 14 }}>
            <Title size={26} style={{ color: color.onFill }}>{master.title}</Title>
            {master.shortDescription !== "" && <Txt tone="onFillSoft">{master.shortDescription}</Txt>}
          </Pressable>
          <View style={{ gap: 12, padding: 18 }}>
            {master.discoveries.length > 0 ? <Trail discoveries={master.discoveries} depth={0} /> : <Txt tone="muted">Nothing found from here yet.</Txt>}
            <Button look="outline" title="Add discovery" onPress={() => router.push({ pathname: "/capture", params: { from: master.id, fromTitle: master.title } })} />
          </View>
        </View>
      ))}
    </ScrollView>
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
