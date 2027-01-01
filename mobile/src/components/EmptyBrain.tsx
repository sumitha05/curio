import { useRouter } from "expo-router";
import { useWindowDimensions, View } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { type Pose, REST } from "@/lib/orbit";
import { Brain } from "./Brain";
import { api } from "@/lib/api";
import { useAction } from "@/lib/use-action";
import { Button, Notice, Title, Txt } from "./ui";

/** The Brain page before there is anything in it. Tapping the brain adds the first thing. */
export function EmptyBrain({ tint, space, onChange }: { onChange: () => void; tint?: string | null; space: number }) {
  const router = useRouter();
  const pose = useSharedValue<Pose>(REST);
  const size = Math.min(320, useWindowDimensions().width * 0.78);
  const example = useAction();
  const add = () => router.push({ pathname: "/capture", params: { first: "1" } });
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 28, paddingHorizontal: 24, paddingBottom: space }}>
      <Brain width={size} height={size * 0.88} tint={tint} pose={pose} facing={null} onTap={add} label="Add your first topic" />
      <View style={{ alignItems: "center", gap: 10 }}>
        <Title size={32} style={{ textAlign: "center" }}>You haven’t added anything yet</Title>
        <Txt size={16} tone="soft" style={{ textAlign: "center", lineHeight: 24 }}>Tap the brain, or start here. What you find will appear around it.</Txt>
      </View>
      <View style={{ gap: 10 }}>
        <Button look="primary" title="Quick Capture" onPress={add} style={{ paddingHorizontal: 28 }} />
        <Button look="tinted" title="Show me an example" busy={example.busy} onPress={() => example.run(() => api("/samples", "POST", {})).then((ok) => void (ok && onChange()))} style={{ paddingHorizontal: 28 }} />
      </View>
      {example.error && <Notice alert>{example.error}</Notice>}
    </View>
  );
}
