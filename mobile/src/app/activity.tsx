import { useRouter } from "expo-router";
import { Heart, MessageCircle, Orbit, Rabbit } from "lucide-react-native";
import { useEffect } from "react";
import { Pressable, View } from "react-native";
import { Avatar } from "@/components/People";
import { StackScreen } from "@/components/Screen";
import { Empty, Loading, Txt } from "@/components/ui";
import { type Activity as Event, api, useApi } from "@/lib/api";
import { byDay, timeLabel } from "@/lib/dates";
import { useColor } from "@/lib/theme";

const WORDS = { like: " likes ", comment: " commented on ", save: " added ", follow: " follows your brain" };
const ICONS = { like: Heart, comment: MessageCircle, save: Rabbit, follow: Orbit };

function KindMark({ kind }: { kind: Event["kind"] }) {
  const color = useColor();
  const Icon = ICONS[kind];
  return (
    <View style={{ position: "absolute", right: -5, bottom: -4, width: 23, height: 23, alignItems: "center", justifyContent: "center", borderRadius: 12, borderWidth: 2, borderColor: color.bg, backgroundColor: kind === "like" ? color.personal : color.fill }}>
      <Icon color={kind === "like" ? color.personalTint : color.onFill} size={11} strokeWidth={2.6} />
    </View>
  );
}

/** Who followed you, and what others did with your topics. */
export default function Activity() {
  const color = useColor();
  const router = useRouter();
  const { data, error, reload } = useApi<Event[]>("/activity");
  const loaded = data !== undefined;
  useEffect(() => {
    if (loaded) api("/activity", "POST", {}).catch(() => {});
  }, [loaded]);
  return (
    <StackScreen title="Notifications">
      {!data && <Loading error={error} retry={reload} />}
      {data?.length === 0 && <Empty>Nothing yet. When someone follows your brain, or likes, saves or comments on one of your topics, you see it here.</Empty>}
      {byDay(data ?? []).map(({ day, entries }) => (
        <View key={day} style={{ gap: 4 }}>
          <Txt bold>{day}</Txt>
          {entries.map((event) => (
            <Pressable key={event.id} accessibilityRole="button" disabled={event.kind === "follow" && !event.by.isPublic} onPress={() => router.push(event.postId ? `/post/${event.postId}` : event.conceptId ? `/shared/${event.conceptId}` : `/person/${event.by.handle}`)} style={({ pressed }) => ({ minHeight: 64, flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 8, opacity: pressed ? 0.6 : 1 })}>
              <View>
                <Avatar person={event.by} size={44} />
                <KindMark kind={event.kind} />
              </View>
              <View style={{ flex: 1 }}>
                <Txt style={{ lineHeight: 21 }}><Txt bold>{event.by.name || "Someone"}</Txt>{WORDS[event.kind]}{event.postId && "your note on "}{event.title && <Txt bold>{event.title}</Txt>}{event.kind === "save" && " to their Rabbit Holes"}</Txt>
                {event.body !== null && <Txt size={14} tone="soft" numberOfLines={2}>{event.body}</Txt>}
                <Txt size={12} tone="muted">{timeLabel(event.at)}</Txt>
              </View>
              {event.isNew && <View accessibilityLabel="New" style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: color.accent }} />}
            </Pressable>
          ))}
        </View>
      ))}
    </StackScreen>
  );
}
