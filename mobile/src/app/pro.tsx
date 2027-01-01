import { useRouter } from "expo-router";
import { ArrowRight } from "lucide-react-native";
import { useState } from "react";
import { Pressable, useWindowDimensions, View } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { Brain } from "@/components/Brain";
import { Avatar } from "@/components/People";
import { StackScreen } from "@/components/Screen";
import { Button, Loading, Notice, Title, Txt } from "@/components/ui";
import { api, type Me, useApi } from "@/lib/api";
import { type Pose, REST } from "@/lib/orbit";
import { BRAIN_COLORS } from "@/lib/pro";
import { useColor } from "@/lib/theme";
import { done, tick } from "@/lib/touch";
import { useAction } from "@/lib/use-action";

/** What Pro adds, and how to get it. */
export default function Pro() {
  const color = useColor();
  const router = useRouter();
  const pose = useSharedValue<Pose>(REST);
  const size = Math.min(260, useWindowDimensions().width * 0.62);
  const { data: me, error, reload } = useApi<Me>("/me");
  const [tried, setTried] = useState<string | null>(null);
  const { busy, error: failed, run } = useAction();

  async function turn(on: boolean) {
    if (!(await run(() => api("/pro", "POST", { on }).then(reload)))) return;
    done();
  }

  const shown = tried ?? me?.brainColor ?? BRAIN_COLORS[0].hex;
  if (!me) {
    return (
      <StackScreen title="Curio Pro">
        <Loading error={error} retry={reload} />
      </StackScreen>
    );
  }
  const ring = { handle: me.handle ?? "", avatar: me.avatar };
  const card = { gap: 14, borderRadius: 24, padding: 18, backgroundColor: color.panel } as const;
  const about = (title: string, words: string) => (
    <View style={{ gap: 4 }}>
      <Title size={27}>{title}</Title>
      <Txt tone="soft">{words}</Txt>
    </View>
  );
  return (
    <StackScreen title="Curio Pro">
      <View style={{ gap: 4 }}>
        <Title size={36}>{me.pro ? "You have Pro" : "More from your brain"}</Title>
        <Txt tone="soft" size={16}>Everything else in Curio is free. Pro adds these three.</Txt>
      </View>

      <View style={card}>
        {about("Colour your brain", "Pick any colour you like. You see it on Brain, and so does everyone who visits you.")}
        <View style={{ alignItems: "center" }}>
          <Brain width={size} height={size * 0.88} tint={shown} pose={pose} facing={null} onTap={() => {}} label="A brain made of dots" />
        </View>
        <View accessibilityRole="radiogroup" accessibilityLabel="Try a colour" style={{ flexDirection: "row", justifyContent: "center", gap: 14 }}>
          {BRAIN_COLORS.map((one) => (
            <Pressable key={one.hex} accessibilityRole="radio" accessibilityLabel={one.name} accessibilityState={{ checked: one.hex === shown }} hitSlop={4} onPress={() => {
              tick();
              setTried(one.hex);
            }} style={{ width: 42, height: 42, alignItems: "center", justifyContent: "center", borderRadius: 21, borderWidth: 2, borderColor: one.hex === shown ? color.ink : "transparent" }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: one.hex }} />
            </Pressable>
          ))}
        </View>
        <Button look="tinted" title={me.pro ? "Pick my colour" : "Try any colour"} onPress={() => router.push("/brain-color")} />
      </View>

      <View style={card}>
        {about("A ring around your picture", "Your picture gets a ring in your brain’s colour, wherever others see it: on your profile, your comments and in their orbit.")}
        <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 20 }}>
          <View style={{ alignItems: "center", gap: 8 }}>
            <Avatar person={ring} size={76} />
            <Txt size={13} tone="muted">Free</Txt>
          </View>
          <ArrowRight color={color.muted} size={22} />
          <View style={{ alignItems: "center", gap: 8 }}>
            <Avatar person={{ ...ring, pro: true, color: shown }} size={76} />
            <Txt size={13} bold>Pro</Txt>
          </View>
        </View>
      </View>

      <View style={card}>
        {about("Insights", "A page that reads your whole brain and tells you:")}
        {[
          ["What you return to", "your most used tags"],
          ["What holds it together", "your most connected topics"],
          ["What you remember best", "from your answers in Revise"],
          ["What is slipping away", "what you didn’t quite remember"],
          ["What stands alone", "topics without a connection"],
        ].map(([title, how]) => (
          <View key={title} style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ marginTop: 7, width: 9, height: 9, borderRadius: 5, backgroundColor: color.accent }} />
            <Txt style={{ flex: 1 }}><Txt bold>{title}</Txt>{`: ${how}`}</Txt>
          </View>
        ))}
        <Button look="tinted" title={me.pro ? "Open my insights" : "See an example"} onPress={() => router.push("/insights")} />
      </View>

      {failed && <Notice alert>{failed}</Notice>}
      {me.canTryPro ? (
        <View style={{ gap: 10 }}>
          <Button look={me.pro ? "secondary" : "primary"} title={me.pro ? "Turn Pro off" : "Try Pro for free"} busy={busy} onPress={() => turn(!me.pro)} />
          <Txt size={13} tone="muted" style={{ textAlign: "center" }}>Pro can’t be bought yet. You’re a tester, so you can turn it on and off.</Txt>
        </View>
      ) : (
        !me.pro && <Notice>Pro can’t be bought yet. It’s coming later.</Notice>
      )}
    </StackScreen>
  );
}
