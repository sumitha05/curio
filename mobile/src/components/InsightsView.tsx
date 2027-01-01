import { useRouter } from "expo-router";
import { Pressable, View } from "react-native";
import type { Insights } from "@/lib/api";
import { useColor } from "@/lib/theme";
import { Heading, Txt } from "./ui";

const DOTS = 24; // in the longest row

/** A made-up brain, to show what Insights are before someone has them. */
export const EXAMPLE: Insights = {
  topics: 32,
  tags: [
    { tag: "space", count: 12 },
    { tag: "design", count: 7 },
    { tag: "food", count: 3 },
  ],
  hubs: [
    { id: "1", title: "Octopus minds", links: 8 },
    { id: "2", title: "Fermentation", links: 5 },
  ],
  alone: 4,
  strongest: [{ id: "3", title: "Black holes", revisions: 5 }],
  slipping: [{ id: "4", title: "Plate tectonics" }],
};

/** What a brain is made of, each part with how it is worked out. `example` can't be opened. */
export function InsightsView({ data, example }: { data: Insights; example?: boolean }) {
  const color = useColor();
  const router = useRouter();
  const most = data.tags[0]?.count ?? 1;
  const part = (title: string, how: string, children: React.ReactNode) => (
    <View style={{ gap: 8 }}>
      <View>
        <Heading>{title}</Heading>
        <Txt size={14} tone="muted">{how}</Txt>
      </View>
      {children}
    </View>
  );
  const list = (topics: { id: string; title: string; about?: string }[]) => (
    <View>
      {topics.map((topic) => (
        <Pressable key={topic.id} accessibilityRole={example ? "text" : "button"} disabled={example} onPress={() => router.push(`/concept/${topic.id}`)} style={({ pressed }) => ({ minHeight: 46, flexDirection: "row", alignItems: "center", gap: 12, opacity: pressed ? 0.6 : 1 })}>
          <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: color.accent }} />
          <Txt bold size={16} numberOfLines={1} style={{ flex: 1 }}>{topic.title}</Txt>
          {topic.about && <Txt size={13} tone="muted">{topic.about}</Txt>}
        </Pressable>
      ))}
    </View>
  );
  const none = (words: string) => <Txt tone="soft">{words}</Txt>;
  return (
    <View style={{ gap: 30 }}>
      {part(
        "What you return to",
        "Your most used tags, by how many topics have them.",
        data.tags.length === 0
          ? none("Nothing yet. Add tags to your topics.")
          : data.tags.map(({ tag, count }) => (
              <View key={tag} accessible accessibilityLabel={`${tag}, ${count} topics`} style={{ gap: 5 }}>
                <View style={{ flexDirection: "row" }}>
                  <Txt bold style={{ flex: 1 }}>{`#${tag}`}</Txt>
                  <Txt tone="muted">{String(count)}</Txt>
                </View>
                <View style={{ flexDirection: "row", gap: 4 }}>
                  {Array.from({ length: DOTS }, (_, i) => (
                    <View key={i} style={{ flex: 1, aspectRatio: 1, borderRadius: 9, backgroundColor: i < Math.max(1, Math.round((count / most) * DOTS)) ? color.accent : color.raised }} />
                  ))}
                </View>
              </View>
            )),
      )}
      {part("What holds it together", "The topics with the most connections to others.", data.hubs.length === 0 ? none("Nothing yet. Connect your topics to each other.") : list(data.hubs.map((hub) => ({ ...hub, about: `${hub.links} connections` }))))}
      {part("What you remember best", "Topics you answered “I remembered it” for in Revise, the longest run first.", data.strongest.length === 0 ? none("Nothing yet. Revise a topic first.") : list(data.strongest.map((one) => ({ ...one, about: one.revisions === 1 ? "remembered once" : `${one.revisions} times in a row` }))))}
      {part("What is slipping away", "Topics you last answered “Not quite” for.", data.slipping.length === 0 ? none("Nothing is slipping.") : list(data.slipping))}
      {part("What stands alone", "Topics that aren’t connected to anything.", none(data.alone === 0 ? "None. Everything is connected." : data.alone === 1 ? "1 topic" : `${data.alone} topics`))}
    </View>
  );
}
