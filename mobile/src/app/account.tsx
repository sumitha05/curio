import { View } from "react-native";
import { StackScreen } from "@/components/Screen";
import { Button, Label, Txt } from "@/components/ui";
import { useSession } from "@/lib/session";

export default function Account() {
  const { session, signOut } = useSession();
  return (
    <StackScreen title="Account">
      <View style={{ gap: 4 }}>
        <Label>Signed in as</Label>
        <Txt bold>{session?.email}</Txt>
      </View>
      <Button title="Sign out" onPress={signOut} />
    </StackScreen>
  );
}
