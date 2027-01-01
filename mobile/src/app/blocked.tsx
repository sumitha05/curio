import { View } from "react-native";
import { Avatar, Name } from "@/components/People";
import { StackScreen } from "@/components/Screen";
import { Button, Empty, Loading, Notice } from "@/components/ui";
import { api, type Person, useApi } from "@/lib/api";
import { useAction } from "@/lib/use-action";

export default function Blocked() {
  const { data, error, reload } = useApi<Person[]>("/blocked");
  const action = useAction();
  return (
    <StackScreen title="Blocked people">
      {action.error && <Notice alert>{action.error}</Notice>}
      {!data && <Loading error={error} retry={reload} />}
      {data?.length === 0 && <Empty>You haven’t blocked anyone.</Empty>}
      {data?.map((person) => (
        <View key={person.handle} style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <Avatar person={person} size={46} />
          <View style={{ flex: 1 }}>
            <Name person={person} />
          </View>
          <Button title="Unblock" disabled={action.busy} onPress={() => action.run(() => api(`/people/${person.handle}/block`, "DELETE").then(reload))} />
        </View>
      ))}
    </StackScreen>
  );
}
