import { useRouter } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { Cover } from "@/components/Dots";
import { StackScreen } from "@/components/Screen";
import { Empty, Loading, Title, Txt } from "@/components/ui";
import { useRevision } from "@/lib/revision";
import { useColor } from "@/lib/theme";
import { tap } from "@/lib/touch";

const DAY = 24 * 60 * 60 * 1000;

function since(dueAt: string) {
  const days = Math.floor((Date.now() - Date.parse(dueAt)) / DAY);
  return days < 1 ? "Ready today" : `Waiting ${days} ${days === 1 ? "day" : "days"}`;
}

/** The topics left to revise, the longest waiting first. */
export default function ToRevise() {
  const color = useColor();
  const router = useRouter();
  const { revision, waiting, refresh } = useRevision();
  return (
    <StackScreen title="Revise">
      {!revision ? (
        <Loading retry={refresh} />
      ) : waiting.length === 0 ? (
        <Empty>All done. Your topics come back here when it’s time to go over them again.</Empty>
      ) : (
        <>
          <Txt tone="soft">{waiting.length === 1 ? "One topic left. See what you remember about it." : `${waiting.length} topics left. Pick one and see what you remember.`}</Txt>
          <View style={{ gap: 12 }}>
            {waiting.map((topic) => (
              <Pressable
                key={topic.id}
                accessibilityRole="button"
                accessibilityLabel={`Revise ${topic.title}`}
                onPress={() => {
                  tap();
                  router.push(`/revise/${topic.id}`);
                }}
                style={({ pressed }) => ({ minHeight: 84, flexDirection: "row", alignItems: "center", gap: 16, overflow: "hidden", borderRadius: 22, paddingRight: 14, backgroundColor: color.panel, transform: [{ scale: pressed ? 0.98 : 1 }] })}
              >
                <Cover topic={topic} width={84} height={84} gap={7} />
                <View style={{ flex: 1, paddingVertical: 10 }}>
                  <Title size={23} accessibilityRole="text" numberOfLines={2}>{topic.title}</Title>
                  <Txt size={13} tone="muted">{since(topic.dueAt)}</Txt>
                </View>
                <ChevronRight color={color.muted} size={20} />
              </Pressable>
            ))}
          </View>
        </>
      )}
    </StackScreen>
  );
}
