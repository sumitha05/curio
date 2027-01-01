import { useRouter } from "expo-router";
import { Bell, CalendarDays, ChartNoAxesColumn, ChevronRight, Eye, HeartHandshake, Settings } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";
import { Avatar } from "@/components/People";
import { ClockShade, IconButton } from "@/components/Screen";
import { Button, Loading, Title, Txt } from "@/components/ui";
import { type AppInfo, type Me, type Progress, useApi } from "@/lib/api";
import { ZONE } from "@/lib/recap";
import { useTabBarSpace } from "@/lib/tab-bar";
import { useColor, useTheme } from "@/lib/theme";
import { tap } from "@/lib/touch";

export default function Profile() {
  const color = useColor();
  const { scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { data, error, reload } = useApi<Progress>(`/progress?zone=${ZONE}`);
  const { data: me, error: meError, reload: reloadMe } = useApi<Me>("/me");
  const { data: app } = useApi<AppInfo>("/app");
  const space = useTabBarSpace();
  return (
    <>
      <ScrollView contentContainerStyle={{ gap: 44, padding: 20, paddingTop: insets.top + 8, paddingBottom: space + 24 }}>
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: "row", justifyContent: "flex-end", marginRight: -10 }}>
            <View>
              <IconButton label={me?.unseen ? `Notifications, ${me.unseen} new` : "Notifications"} onPress={() => router.push("/activity")}>
                <Bell color={color.accent} size={24} />
              </IconButton>
              {me && me.unseen > 0 && (
                <View pointerEvents="none" style={{ position: "absolute", top: 3, right: 1, minWidth: 20, height: 20, alignItems: "center", justifyContent: "center", borderRadius: 10, paddingHorizontal: 5, backgroundColor: color.personal }}>
                  <Txt bold size={12} tone="personalTint" allowFontScaling={false} style={{ lineHeight: 16 }}>{me.unseen > 99 ? "99+" : String(me.unseen)}</Txt>
                </View>
              )}
            </View>
            <IconButton label="Settings" onPress={() => router.push("/settings")}>
              <Settings color={color.accent} size={24} />
            </IconButton>
          </View>
          {me ? <Who me={me} topics={data?.topics} /> : <Loading error={meError} retry={reloadMe} />}
        </View>

        {me && (
          <View style={{ borderRadius: 26, paddingVertical: 10, backgroundColor: color.panel }}>
            <Item icon={<Eye color={color.accent} size={23} />} title={me.isPublic ? "See your brain as others do" : "Share your brain"} value={me.isPublic ? "" : "Private"} onPress={() => router.push(me.isPublic && me.handle ? `/person/${me.handle}` : "/edit-profile")} />
            <Item icon={<CalendarDays color={color.accent} size={23} />} title="Recaps" onPress={() => router.push("/recaps")} />
            <Item icon={<View style={{ width: 23, height: 23, borderRadius: 12, borderWidth: 1, borderColor: color.line, backgroundColor: me.brainColor ?? (scheme === "dark" ? color.onFill : color.fill) }} />} title="Brain colour" onPress={() => router.push("/brain-color")} />
            <Item icon={<ChartNoAxesColumn color={color.accent} size={23} />} title="Insights" onPress={() => router.push("/insights")} />
            {(app?.supportUrl || app?.sourceUrl) && <Item icon={<HeartHandshake color={color.accent} size={23} />} title="Support Curio" onPress={() => router.push("/support")} />}
          </View>
        )}

        {data ? <Grown progress={data} /> : <Loading error={error} retry={reload} />}
        {data && <Streak days={data.streak} week={data.week} />}
      </ScrollView>
      <ClockShade />
    </>
  );
}

/** Who you are, in the middle of the page. */
function Who({ me, topics }: { me: Me; topics?: number }) {
  const router = useRouter();
  const numbers = [[topics, "topic"], [me.followers, "follower"], [me.likes, "like"]] as const;
  return (
    <View style={{ alignItems: "center", gap: 20 }}>
      <Avatar person={{ handle: me.handle ?? "", avatar: me.avatar, color: me.brainColor }} size={116} />
      <View style={{ alignItems: "center", gap: 2 }}>
        <Title size={38} style={{ textAlign: "center" }}>{me.name || "Who are you?"}</Title>
        <Txt size={16} tone="muted">{me.handle ? `@${me.handle}` : "Add your name and a username"}</Txt>
        {me.bio !== "" && <Txt tone="soft" style={{ maxWidth: 300, paddingTop: 10, textAlign: "center", lineHeight: 23 }}>{me.bio}</Txt>}
      </View>
      <View style={{ flexDirection: "row", alignSelf: "stretch" }}>
        {numbers.map(([count, name]) => (
          <View key={name} accessible style={{ flex: 1, alignItems: "center" }}>
            <Title size={30} accessibilityRole="text">{count === undefined ? " " : String(count)}</Title>
            <Txt size={13} tone="muted">{count === 1 ? name : `${name}s`}</Txt>
          </View>
        ))}
      </View>
      <Button look="tinted" title={me.name && me.handle ? "Edit profile" : "Set up your profile"} onPress={() => router.push("/edit-profile")} style={{ minWidth: 190 }} />
    </View>
  );
}

/** A line in the menu. */
function Item({ icon, title, value, onPress }: { icon: ReactNode; title: string; value?: string; onPress: () => void }) {
  const color = useColor();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={() => {
      tap();
      onPress();
    }} style={({ pressed }) => ({ minHeight: 62, flexDirection: "row", alignItems: "center", gap: 18, paddingHorizontal: 20, opacity: pressed ? 0.6 : 1 })}>
      {icon}
      <Txt size={17} style={{ flex: 1 }}>{title}</Txt>
      {value ? <Txt size={14} tone="muted">{value}</Txt> : null}
      <ChevronRight color={color.muted} size={20} />
    </Pressable>
  );
}

const ROWS = 9;

/** How many topics there are, and how that came about: a column of dots for each step since the first one, as high as the topics there were. */
function Grown({ progress: { topics, connections, notes, images, growth, since, recent } }: { progress: Progress }) {
  const color = useColor();
  const width = Math.round(useWindowDimensions().width - 40);
  const gap = width / growth.length;
  const most = Math.max(1, ...growth);
  const start = new Date(since).toLocaleDateString("en", { day: "numeric", month: "long", year: "numeric" });
  return (
    <View style={{ gap: 12 }}>
      <Svg width={width} height={ROWS * gap} accessible accessibilityLabel={`${topics} topics since ${start}`}>
        {growth.flatMap((count, week) => {
          const high = count === 0 ? 0 : Math.max(1, Math.round((count / most) * ROWS));
          return Array.from({ length: ROWS }, (_, row) => {
            const on = row < high;
            return <Circle key={`${week}-${row}`} cx={(week + 0.5) * gap} cy={(ROWS - row - 0.5) * gap} r={on ? gap * (0.24 + (0.16 * (row + 1)) / high) : gap * 0.09} fill={on ? color.accent : color.line} opacity={on ? 0.45 + (0.55 * (week + 1)) / growth.length : 0.6} />;
          });
        })}
      </Svg>
      <View>
        <Title size={46}>{topics === 1 ? "1 topic" : `${topics} topics`}</Title>
        <Txt tone="soft" size={16}>{topics === 0 ? "Tap + to add the first thing you find." : `Growing since ${start}, ${recent === 0 ? "with nothing new this week" : `with ${recent} new this week`}.`}</Txt>
      </View>
      <View style={{ flexDirection: "row", gap: 24 }}>
        {([[connections, "connection"], [notes, "note"], [images, "image"]] as const).map(([count, name]) => (
          <Txt key={name} tone="muted"><Txt bold>{count}</Txt>{` ${name}${count === 1 ? "" : "s"}`}</Txt>
        ))}
      </View>
    </View>
  );
}

/** The days in a row something was added, with a dot for each of the last seven. */
function Streak({ days, week }: { days: number; week: boolean[] }) {
  const color = useColor();
  const today = new Date();
  const name = (ago: number) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - ago).toLocaleDateString("en", { weekday: "narrow" });
  return (
    <View style={{ gap: 14 }}>
      <View>
        <Title size={27}>{days === 0 ? "No streak yet" : days === 1 ? "1 day in a row" : `${days} days in a row`}</Title>
        {!week[6] && <Txt tone="muted">{days > 0 ? "Add something today to keep it going." : "Add something today to start one."}</Txt>}
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        {week.map((on, i) => (
          <View key={i} style={{ alignItems: "center", gap: 6 }}>
            <View style={{ width: 30, height: 30, alignItems: "center", justifyContent: "center" }}>
              <View style={[{ borderRadius: 15, width: on ? 26 : 9, height: on ? 26 : 9, backgroundColor: on ? color.accent : color.line }, on && { boxShadow: `0 0 12px ${color.accent}66` }]} />
            </View>
            <Txt size={12} tone={i === 6 ? "ink" : "muted"} bold={i === 6}>{name(6 - i)}</Txt>
          </View>
        ))}
      </View>
    </View>
  );
}
