import { useRouter } from "expo-router";
import { SquarePen } from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Choice } from "@/components/Choice";
import { Feed } from "@/components/Feed";
import { ClockShade, IconButton } from "@/components/Screen";
import { Button, Empty, Title, Txt } from "@/components/ui";
import { useTabBarSpace } from "@/lib/tab-bar";
import { useColor } from "@/lib/theme";

/** Notes that people chose to put out, like a signal that jumps from one brain to another. */
export default function Synapse() {
  const color = useColor();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const space = useTabBarSpace();
  const [from, setFrom] = useState<"all" | "orbit">("all");
  const post = <Button look="primary" title="Post a note" onPress={() => router.push("/new-post")} />;
  return (
    <>
      <Feed
        query={from === "orbit" ? "from=orbit" : ""}
        top={insets.top + 12}
        bottom={space + 10}
        header={
          <View style={{ gap: 14, paddingHorizontal: 6 }}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <View style={{ flex: 1 }}>
                <Title>Synapse</Title>
                <Txt size={14} tone="muted">Where notes jump between brains</Txt>
              </View>
              <IconButton label="Post a note" onPress={() => router.push("/new-post")}>
                <SquarePen color={color.accent} size={23} />
              </IconButton>
            </View>
            <Choice bare label="Whose notes" value={from} onChange={setFrom} options={[{ value: "all", label: "Everyone" }, { value: "orbit", label: "Your orbit" }]} />
          </View>
        }
        empty={
          from === "orbit" ? (
            <View>
              <Empty>Nothing from your orbit yet. Follow more brains, and the notes they post appear here.</Empty>
              <Button look="primary" title="Find people" onPress={() => router.push("/people")} />
            </View>
          ) : (
            <View>
              <Empty>It’s quiet here. Post one of your notes, and it jumps to everyone on Curio.</Empty>
              {post}
            </View>
          )
        }
      />
      <ClockShade />
    </>
  );
}
