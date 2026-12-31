import { useRouter } from "expo-router";
import { CircleUser } from "lucide-react-native";
import { useEffect, useState } from "react";
import { FlatList, Pressable, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { IconButton } from "@/components/Screen";
import { Empty, Field, Loading, Notice, Title, Txt } from "@/components/ui";
import { type ConceptMatch, messageFor, useApi } from "@/lib/api";
import { color } from "@/lib/theme";

export default function Concepts() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setQ(text.trim()), 250);
    return () => clearTimeout(timer);
  }, [text]);
  const { data, error, reload } = useApi<ConceptMatch[]>(`/concepts?q=${encodeURIComponent(q)}`);

  async function refresh() {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  }

  return (
    <View style={{ flex: 1, paddingTop: insets.top + 12 }}>
      <View style={{ gap: 12, paddingHorizontal: 20, paddingBottom: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Title style={{ flex: 1 }}>Concepts</Title>
          <IconButton label="Account" onPress={() => router.push("/account")}>
            <CircleUser color={color.muted} size={24} />
          </IconButton>
        </View>
        <Field accessibilityLabel="Search concepts" placeholder="Search concepts" value={text} onChangeText={setText} autoCorrect={false} returnKeyType="search" style={{ backgroundColor: color.panel }} />
        {data && error ? <Notice alert>{messageFor(error)}</Notice> : null}
      </View>
      <FlatList
        data={data ?? []}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ gap: 10, paddingHorizontal: 20, paddingBottom: 24 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={color.muted} colors={[color.bg]} />}
        ListEmptyComponent={data ? <Empty>{q ? "Nothing matches that search." : "No concepts yet. Tap + to capture the first thing you find."}</Empty> : <Loading error={error} retry={reload} />}
        renderItem={({ item }) => (
          <Pressable accessibilityRole="button" onPress={() => router.push(`/concept/${item.id}`)} style={({ pressed }) => ({ gap: 4, borderRadius: 14, padding: 18, backgroundColor: pressed ? color.raised : color.panel })}>
            <Title size={23} accessibilityRole="text">{item.title}</Title>
            <Txt tone="muted" numberOfLines={3}>{item.shortDescription || "Quick capture · add a description"}</Txt>
            {item.isMaster && <Txt size={12} tone="soft">Master topic</Txt>}
          </Pressable>
        )}
      />
    </View>
  );
}
