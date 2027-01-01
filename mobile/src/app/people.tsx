import { useRouter } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Avatar, Name } from "@/components/People";
import { StackScreen } from "@/components/Screen";
import { Button, Empty, Field, Heading, Loading, Notice, Title, Txt } from "@/components/ui";
import { type Me, messageFor, type Orbit, type PersonCard, useApi } from "@/lib/api";
import { dayLabel } from "@/lib/dates";
import { useCard, useColor } from "@/lib/theme";
import { tap } from "@/lib/touch";

/** The people who share their brain. */
export default function People() {
  const color = useColor();
  const card = useCard();
  const router = useRouter();
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setQ(text.trim()), 250);
    return () => clearTimeout(timer);
  }, [text]);
  const { data, error, reload } = useApi<PersonCard[]>(`/people?q=${encodeURIComponent(q)}`);
  const { data: me } = useApi<Me>("/me");
  const { data: orbit } = useApi<Orbit>("/orbit");
  const following = new Set(orbit?.people.map((person) => person.handle));
  const others = data?.filter((person) => q !== "" || !following.has(person.handle));
  function visit(handle: string) {
    tap();
    router.push(`/person/${handle}`);
  }

  return (
    <StackScreen title="Other brains">
      <Field accessibilityLabel="Find people" placeholder="Find someone by name or @username" value={text} onChangeText={setText} autoCorrect={false} autoCapitalize="none" />
      {me && !me.isPublic && q === "" && (
        <View style={[card, { gap: 14, padding: 18 }]}>
          <View style={{ gap: 2 }}>
            <Title size={24}>Share your own</Title>
            <Txt tone="soft">Your brain is private. Share it, and others can visit, like and comment on your topics.</Txt>
          </View>
          <Button look="tinted" title="Set up your profile" onPress={() => router.push("/edit-profile")} />
        </View>
      )}
      {orbit && orbit.people.length > 0 && q === "" && (
        <View style={{ gap: 6 }}>
          <Heading>In your orbit</Heading>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 16, paddingHorizontal: 20, paddingVertical: 10 }}>
            {orbit.people.map((person) => (
              <Pressable key={person.handle} accessibilityRole="button" accessibilityLabel={`Visit ${person.name}${person.fresh ? `, ${person.fresh} new` : ""}`} onPress={() => visit(person.handle)} style={({ pressed }) => ({ width: 76, alignItems: "center", gap: 6, opacity: pressed ? 0.6 : 1 })}>
                <View style={[{ borderRadius: 32 }, person.fresh > 0 && { boxShadow: `0 0 16px 3px ${color.accent}a0` }]}>
                  <Avatar person={person} size={64} />
                </View>
                <Txt size={13} bold={person.fresh > 0} numberOfLines={1}>{person.name}</Txt>
                <Txt size={12} tone={person.fresh ? "accent" : "muted"} style={{ marginTop: -6 }}>{person.fresh ? `${person.fresh} new` : "Nothing new"}</Txt>
              </Pressable>
            ))}
          </ScrollView>
          {orbit.latest.slice(0, 5).map((topic) => (
            <Pressable key={topic.id} accessibilityRole="button" onPress={() => router.push(`/shared/${topic.id}`)} style={({ pressed }) => ({ minHeight: 54, flexDirection: "row", alignItems: "center", gap: 14, opacity: pressed ? 0.6 : 1 })}>
              <Avatar person={topic.by} size={32} />
              <View style={{ flex: 1 }}>
                <Txt bold numberOfLines={1}>{topic.title}</Txt>
                <Txt size={13} tone="muted" numberOfLines={1}>{`${topic.by.name}, ${dayLabel(topic.at).replace(/^(Today|Yesterday)$/, (day) => day.toLowerCase())}`}</Txt>
              </View>
            </Pressable>
          ))}
        </View>
      )}
      {others && others.length > 0 && <Heading>{q ? "Found" : "To discover"}</Heading>}
      {data && error ? <Notice alert>{messageFor(error)}</Notice> : null}
      {!data && <Loading error={error} retry={reload} />}
      {data?.length === 0 && !(q === "" && following.size > 0) && <Empty>{q ? "Nobody by that name shares their brain." : "Nobody shares their brain yet. You could be the first."}</Empty>}
      <View style={{ gap: 6 }}>
        {others?.map((person) => (
          <Pressable
            key={person.handle}
            accessibilityRole="button"
            accessibilityLabel={`Visit ${person.name}`}
            onPress={() => visit(person.handle)}
            style={({ pressed }) => ({ minHeight: 84, flexDirection: "row", alignItems: "center", gap: 14, opacity: pressed ? 0.6 : 1 })}
          >
            <Avatar person={person} size={58} />
            <View style={{ flex: 1, gap: 1 }}>
              <Name person={person} size={17} />
              <Txt size={13} tone="muted" numberOfLines={1}>{`@${person.handle}`}</Txt>
              <Txt size={13} tone="soft" numberOfLines={1}>{`${person.topics} ${person.topics === 1 ? "topic" : "topics"}, ${person.likes} ${person.likes === 1 ? "like" : "likes"}`}</Txt>
            </View>
            <ChevronRight color={color.muted} size={20} />
          </Pressable>
        ))}
      </View>
    </StackScreen>
  );
}
