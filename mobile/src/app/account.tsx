import * as Application from "expo-application";
import { View } from "react-native";
import { StackScreen } from "@/components/Screen";
import { Button, Label, Notice, Txt } from "@/components/ui";
import { useSession } from "@/lib/session";
import { useTheme } from "@/lib/theme";
import { canUpdate, useUpdate } from "@/lib/update";

export default function Account() {
  const { session, signOut } = useSession();
  const { scheme, toggle } = useTheme();
  const { check, checking, message } = useUpdate();
  return (
    <StackScreen title="Account">
      <View style={{ gap: 4 }}>
        <Label>Signed in as</Label>
        <Txt bold>{session?.email}</Txt>
      </View>
      <Button look="outline" title={scheme === "dark" ? "Switch to light mode" : "Switch to dark mode"} onPress={toggle} />
      <View style={{ gap: 10 }}>
        <Label>Version {Application.nativeApplicationVersion}</Label>
        {canUpdate && <Button look="outline" title="Check for updates" busy={checking} onPress={() => check(true)} />}
        {message && <Notice>{message}</Notice>}
      </View>
      <Button title="Sign out" onPress={signOut} />
    </StackScreen>
  );
}
