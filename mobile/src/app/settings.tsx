import * as Application from "expo-application";
import { useRouter } from "expo-router";
import { Ban, ChevronRight, MessageCircle, ShieldCheck } from "lucide-react-native";
import { Alert, Linking, Switch, View } from "react-native";
import { Choice } from "@/components/Choice";
import { Row } from "@/components/People";
import { StackScreen } from "@/components/Screen";
import { Button, Heading, Notice, Txt } from "@/components/ui";
import { api, type AppInfo, SITE, useApi } from "@/lib/api";
import { useOffline } from "@/lib/offline";
import { useRevision } from "@/lib/revision";
import { useSession } from "@/lib/session";
import { type Look, useColor, useTheme } from "@/lib/theme";
import { tick } from "@/lib/touch";
import { useAction } from "@/lib/use-action";
import { canUpdate, useUpdate } from "@/lib/update";

const LOOKS: { value: Look; label: string }[] = [
  { value: "auto", label: "Automatic" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];
const HOURS = [
  { value: "9", label: "9 AM" },
  { value: "13", label: "1 PM" },
  { value: "19", label: "7 PM" },
];

const HELLO = "Say hi to the mind behind Curio";
/** Starts an email to whoever runs Curio, or shows the address when the phone has no email app. */
const write = (email: string) => Linking.openURL(`mailto:${email}?subject=${encodeURIComponent("About Curio")}`).catch(() => Alert.alert(HELLO, `Write to ${email}`));

/** How Curio looks and reminds, and the account. */
export default function Settings() {
  const color = useColor();
  const router = useRouter();
  const { session, signOut } = useSession();
  const { look, choose } = useTheme();
  const { check, checking, message } = useUpdate();
  const { revision, on, hour, blocked, change } = useRevision();
  const { waiting } = useOffline();
  const remove = useAction();
  const email = useApi<AppInfo>("/app").data?.contactEmail;

  function confirmDelete() {
    Alert.alert("Delete your account?", "All your topics, notes, photos, likes and comments are deleted. This can’t be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete everything",
        style: "destructive",
        onPress: async () => {
          if (await remove.run(() => api("/me", "DELETE"))) signOut();
        },
      },
    ]);
  }
  function leave() {
    if (waiting === 0) return signOut();
    Alert.alert("Sign out and lose what wasn’t sent?", "Some of your changes are only on this phone. Connect to the internet first to keep them.", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign out", style: "destructive", onPress: signOut },
    ]);
  }
  const missing = revision ? revision.needed - revision.masters : 0;
  return (
    <StackScreen title="Settings">
      <View style={{ gap: 36 }}>
        <View style={{ gap: 10 }}>
          <Heading>Appearance</Heading>
          <Choice bare label="Appearance" options={LOOKS} value={look} onChange={choose} />
        </View>
        <View style={{ gap: 10 }}>
          <Heading>Reminders</Heading>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <Txt style={{ flex: 1 }}>Revision reminders</Txt>
              <Switch
                accessibilityLabel="Revision reminders"
                value={on}
                onValueChange={(value) => {
                  tick();
                  change({ on: value });
                }}
                trackColor={{ false: color.chip, true: color.fill }}
                thumbColor="#ffffff"
              />
            </View>
            {on && missing > 0 && revision && <Txt size={14} tone="muted">{`These start once you have ${revision.needed} Master topics. You have ${revision.masters}.`}</Txt>}
            {on && missing <= 0 && !blocked && <Choice label="At most one a day, around" options={HOURS} value={String(hour)} onChange={(value) => change({ hour: Number(value) })} />}
            {on && blocked && (
              <View style={{ gap: 10 }}>
                <Txt size={14} tone="muted">Your phone doesn’t let Curio show notifications.</Txt>
                <Button look="tinted" title="Open phone settings" onPress={() => Linking.openSettings()} />
              </View>
            )}
        </View>
        <View style={{ gap: 10 }}>
          <Heading>App</Heading>
          {message && <Notice>{message}</Notice>}
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Txt>Version {Application.nativeApplicationVersion}</Txt>
            {canUpdate && <Button look="tinted" title="Check for updates" busy={checking} onPress={() => check(true)} />}
          </View>
        </View>
        <View style={{ gap: 14 }}>
          <Heading>Account</Heading>
          {session?.email && <Txt tone="muted">{`Signed in as ${session.email}`}</Txt>}
          <Row icon={<Ban color={color.accent} size={22} />} title="Blocked people" end={<ChevronRight color={color.muted} size={20} />} onPress={() => router.push("/blocked")} />
          <Row icon={<ShieldCheck color={color.accent} size={22} />} title="Privacy policy" end={<ChevronRight color={color.muted} size={20} />} onPress={() => Linking.openURL(`${SITE}/privacy`)} />
          {email && <Row icon={<MessageCircle color={color.accent} size={22} />} title={HELLO} end={<ChevronRight color={color.muted} size={20} />} onPress={() => write(email)} />}
          {remove.error && <Notice alert>{remove.error}</Notice>}
          <Button title="Sign out" onPress={leave} />
          <Button look="quiet" title="Delete account" busy={remove.busy} onPress={confirmDelete} />
        </View>
      </View>
    </StackScreen>
  );
}
