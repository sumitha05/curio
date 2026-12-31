import * as Application from "expo-application";
import { Bell, Moon, Sun } from "lucide-react-native";
import { Linking, ScrollView, Switch, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Choice } from "@/components/Choice";
import { Button, Label, Notice, Title, Txt } from "@/components/ui";
import { useRevision } from "@/lib/revision";
import { useSession } from "@/lib/session";
import { useTabBarSpace } from "@/lib/tab-bar";
import { useCard, useColor, useTheme } from "@/lib/theme";
import { canUpdate, useUpdate } from "@/lib/update";

const HOURS = [
  { value: "9", label: "9 AM" },
  { value: "13", label: "1 PM" },
  { value: "19", label: "7 PM" },
];

export default function Profile() {
  const color = useColor();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const { session, signOut } = useSession();
  const { scheme, toggle } = useTheme();
  const { check, checking, message } = useUpdate();
  const { revision, on, hour, blocked, change } = useRevision();
  const missing = revision ? revision.needed - revision.masters : 0;
  const dark = scheme === "dark";
  const Icon = dark ? Moon : Sun;
  return (
    <ScrollView contentContainerStyle={{ gap: 16, padding: 20, paddingTop: insets.top + 12, paddingBottom: useTabBarSpace() }}>
      <Title>Profile</Title>
      <View style={[card, { gap: 4, padding: 18 }]}>
        <Label>Signed in as</Label>
        <Txt bold>{session?.email}</Txt>
      </View>
      <View style={[card, { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 18, paddingVertical: 10 }]}>
        <Icon color={color.accent} size={20} />
        <Txt style={{ flex: 1 }}>Dark mode</Txt>
        <Switch accessibilityLabel="Dark mode" value={dark} onValueChange={toggle} trackColor={{ false: color.chip, true: color.fill }} thumbColor="#ffffff" />
      </View>
      <View style={[card, { gap: 12, paddingHorizontal: 18, paddingVertical: 10 }]}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Bell color={color.accent} size={20} />
          <Txt style={{ flex: 1 }}>Revision reminders</Txt>
          <Switch accessibilityLabel="Revision reminders" value={on} onValueChange={(value) => change({ on: value })} trackColor={{ false: color.chip, true: color.fill }} thumbColor="#ffffff" />
        </View>
        {on && missing > 0 && revision && (
          <Txt size={13} tone="muted" style={{ paddingBottom: 6 }}>{`These start once you have ${revision.needed} Master topics. You have ${revision.masters}.`}</Txt>
        )}
        {on && missing <= 0 && !blocked && <Choice label="At most one a day, around" options={HOURS} value={String(hour)} onChange={(value) => change({ hour: Number(value) })} />}
        {on && blocked && (
          <View style={{ gap: 10, paddingBottom: 6 }}>
            <Txt size={13} tone="muted">Your phone doesn’t let Curio show notifications.</Txt>
            <Button look="tinted" title="Open phone settings" onPress={() => Linking.openSettings()} />
          </View>
        )}
      </View>
      <View style={[card, { gap: 12, padding: 18 }]}>
        <Label>Version {Application.nativeApplicationVersion}</Label>
        {canUpdate && <Button look="tinted" title="Check for updates" busy={checking} onPress={() => check(true)} />}
        {message && <Notice>{message}</Notice>}
      </View>
      <Button title="Sign out" onPress={signOut} />
    </ScrollView>
  );
}
