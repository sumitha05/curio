import { useLocalSearchParams, useRouter } from "expo-router";
import { SlidersHorizontal } from "lucide-react-native";
import { useEffect, useState } from "react";
import { FlatList, Pressable, RefreshControl, ScrollView, View } from "react-native";
import Animated, { FadeInUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Badges, useCardColor } from "@/components/Badges";
import { Empty, Field, Loading, Notice, Title, Txt } from "@/components/ui";
import { type ConceptSummary, messageFor, useApi } from "@/lib/api";
import { iosEasing } from "@/lib/motion";
import { KIND_FILTERS, SORTS, TYPE_FILTERS } from "@/lib/types";
import { useTabBarSpace } from "@/lib/tab-bar";
import { useCard, useColor } from "@/lib/theme";

export default function Concepts() {
  const { tag = "" } = useLocalSearchParams<{ tag?: string }>(); // also set by tapping a tag elsewhere
  const color = useColor();
  const card = useCard();
  const cardColor = useCardColor();
  const insets = useSafeAreaInsets();
  const tabBarSpace = useTabBarSpace();
  const router = useRouter();
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [filtering, setFiltering] = useState(false);
  const [filter, setFilter] = useState({ sort: "recent", kind: "", status: "" });
  const filters = [filter.sort !== "recent", filter.kind, filter.status].filter(Boolean).length;
  const [refreshing, setRefreshing] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setQ(text.trim()), 250);
    return () => clearTimeout(timer);
  }, [text]);
  const { data, error, reload } = useApi<ConceptSummary[]>(`/concepts?q=${encodeURIComponent(q)}&tag=${encodeURIComponent(tag)}&sort=${filter.sort}&kind=${filter.kind}&status=${filter.status}`);
  const { data: tags = [], reload: reloadTags } = useApi<string[]>("/tags");

  // While looking for something, the tags that match come first.
  const typed = text.trim().replace(/^#/, "").toLowerCase();
  const isLike = (name: string) => typed !== "" && name.toLowerCase().includes(typed);
  const shownTags = [...tags.filter(isLike), ...tags.filter((name) => !isLike(name))];

  async function refresh() {
    setRefreshing(true);
    await Promise.all([reload(), reloadTags()]);
    setRefreshing(false);
  }

  return (
    <View style={{ flex: 1, paddingTop: insets.top + 12 }}>
      <View style={{ gap: 12, paddingHorizontal: 20, paddingBottom: 12 }}>
        <Title>Concepts</Title>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Field accessibilityLabel="Search concepts" placeholder="Search words or #tags" value={text} onChangeText={setText} autoCorrect={false} autoCapitalize="none" returnKeyType="search" style={{ flex: 1 }} />
          <Pressable accessibilityRole="button" accessibilityLabel={`Sort and filter${filters ? `, ${filters} on` : ""}`} accessibilityState={{ expanded: filtering }} onPress={() => setFiltering(!filtering)} style={{ width: 50, height: 50, alignItems: "center", justifyContent: "center", borderRadius: 14, backgroundColor: filters ? color.fill : color.field }}>
            <SlidersHorizontal color={filters ? color.onFill : color.accent} size={20} />
          </Pressable>
        </View>
        {filtering && (
          <Animated.View entering={FadeInUp.duration(260).easing(iosEasing)} style={{ gap: 10 }}>
            <Options label="Sort by" options={SORTS} value={filter.sort} onChange={(sort) => setFilter({ ...filter, sort })} />
            <Options label="Topics" options={KIND_FILTERS} value={filter.kind} onChange={(kind) => setFilter({ ...filter, kind })} />
            <Options label="Type" options={TYPE_FILTERS} value={filter.status} onChange={(status) => setFilter({ ...filter, status })} />
          </Animated.View>
        )}
        {data && error ? <Notice alert>{messageFor(error)}</Notice> : null}
      </View>
      {tags.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ flexGrow: 0, flexShrink: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingBottom: 12 }}>
          {shownTags.map((name) => (
            <Pressable key={name} accessibilityRole="button" accessibilityLabel={`Tag ${name}`} accessibilityState={{ selected: name === tag }} hitSlop={4} onPress={() => router.setParams({ tag: name === tag ? "" : name })} style={{ minHeight: 40, justifyContent: "center", borderRadius: 20, paddingHorizontal: 14, backgroundColor: name === tag ? color.fill : color.raised }}>
              <Txt size={14} tone={name === tag ? "onFill" : "soft"}>#{name}</Txt>
            </Pressable>
          ))}
        </ScrollView>
      )}
      <FlatList
        data={data ?? []}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ gap: 10, paddingHorizontal: 20, paddingBottom: tabBarSpace }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={color.muted} colors={[color.accent]} />}
        ListEmptyComponent={data ? <Empty>{q || tag || filters ? "Nothing matches that search." : "No concepts yet. Tap + to capture the first thing you find."}</Empty> : <Loading error={error} retry={reload} />}
        renderItem={({ item }) => (
          <Pressable accessibilityRole="button" onPress={() => router.push(`/concept/${item.id}`)} style={({ pressed }) => [card, { gap: 4, padding: 18, opacity: pressed ? 0.7 : 1 }, { backgroundColor: cardColor(item) }]}>
            <Title size={23} accessibilityRole="text">{item.title}</Title>
            <Txt tone={item.isMaster || item.status === "personal" ? "soft" : "muted"} numberOfLines={3}>{item.shortDescription || "Quick capture · add a description"}</Txt>
            <Badges {...item} />
          </Pressable>
        )}
      />
    </View>
  );
}

function Options({ label, options, value, onChange }: { label: string; options: readonly { value: string; label: string }[]; value: string; onChange: (value: string) => void }) {
  const color = useColor();
  return (
    <View style={{ gap: 6 }}>
      <Txt size={13} tone="muted">{label}</Txt>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {options.map((option) => (
          <Pressable key={option.value} accessibilityRole="radio" accessibilityState={{ checked: option.value === value }} hitSlop={4} onPress={() => onChange(option.value)} style={{ minHeight: 38, justifyContent: "center", borderRadius: 19, paddingHorizontal: 14, backgroundColor: option.value === value ? color.fill : color.raised }}>
            <Txt size={13} tone={option.value === value ? "onFill" : "soft"}>{option.label}</Txt>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
