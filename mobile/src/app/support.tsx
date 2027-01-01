import { Linking, useWindowDimensions, View } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { Brain } from "@/components/Brain";
import { StackScreen } from "@/components/Screen";
import { Button, Loading, Title, Txt } from "@/components/ui";
import { type AppInfo, useApi } from "@/lib/api";
import { type Pose, REST } from "@/lib/orbit";

/** How to help Curio, for those who want to. Nothing in the app depends on it. */
export default function Support() {
  const pose = useSharedValue<Pose>(REST);
  const size = Math.min(260, useWindowDimensions().width * 0.62);
  const { data, error, reload } = useApi<AppInfo>("/app");
  return (
    <StackScreen title="Support Curio">
      <View style={{ alignItems: "center" }}>
        <Brain width={size} height={size * 0.88} pose={pose} facing={null} onTap={() => {}} label="A brain made of dots" />
      </View>
      <View style={{ gap: 8 }}>
        <Title size={36}>Curio is free</Title>
        <Txt size={16} tone="soft" style={{ lineHeight: 24 }}>Everything in it is open to everyone, and nothing is held back. If you enjoy it and want to help keep it running, you can chip in. If not, that’s fine too.</Txt>
      </View>
      {!data && <Loading error={error} retry={reload} />}
      <View style={{ gap: 12 }}>
        {data?.supportUrl && <Button look="primary" title="Support Curio" onPress={() => Linking.openURL(data.supportUrl!)} />}
        {data?.sourceUrl && <Button look="tinted" title="See how it’s made" onPress={() => Linking.openURL(data.sourceUrl!)} />}
      </View>
    </StackScreen>
  );
}
