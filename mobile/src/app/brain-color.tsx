import { useRouter } from "expo-router";
import { Check } from "lucide-react-native";
import { useState } from "react";
import { Pressable, useWindowDimensions, View } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { Brain } from "@/components/Brain";
import { ColorPicker } from "@/components/ColorPicker";
import { Avatar } from "@/components/People";
import { StackScreen } from "@/components/Screen";
import { Button, Field, Loading, Notice, Txt } from "@/components/ui";
import { api, type Me, useApi } from "@/lib/api";
import { fromHsv, inkOn, isHex, shine, toHsv } from "@/lib/color";
import { type Pose, REST } from "@/lib/orbit";
import { BRAIN_COLORS } from "@/lib/pro";
import { useColor, useTheme } from "@/lib/theme";
import { done, tick } from "@/lib/touch";
import { useAction } from "@/lib/use-action";

/** Chooses the colour of your brain. Everyone can try them on, and keeping one needs Pro. */
export default function BrainColor() {
  const { data: me, error, reload } = useApi<Me>("/me");
  if (me) return <Picker me={me} />;
  return (
    <StackScreen title="Brain colour">
      <Loading error={error} retry={reload} />
    </StackScreen>
  );
}

function Picker({ me }: { me: Me }) {
  const color = useColor();
  const { scheme } = useTheme();
  const router = useRouter();
  const pose = useSharedValue<Pose>(REST);
  const size = Math.min(290, useWindowDimensions().width * 0.7);
  const own = scheme === "dark" ? "#ffffff" : color.fill; // Curio's own colour
  const [picked, setPicked] = useState(me.brainColor ?? ""); // empty for Curio's own
  const [hsv, setHsv] = useState(() => toHsv(me.brainColor ?? BRAIN_COLORS[0].hex)); // kept apart, because grey and black have no hue of their own
  const [typed, setTyped] = useState<string | null>(null);
  const { busy, error, run } = useAction();

  function choose(hex: string) {
    setPicked(hex);
    setTyped(null);
    if (hex) setHsv(toHsv(hex));
  }

  async function keep() {
    if (!me.pro) return router.push("/pro");
    if (!(await run(() => api("/me", "PATCH", { brainColor: picked })))) return;
    done();
    router.back();
  }

  return (
    <StackScreen title="Brain colour">
      <View style={{ alignItems: "center" }}>
        <Brain width={size} height={size * 0.88} tint={picked} pose={pose} facing={null} onTap={() => {}} label="Your brain in this colour" />
      </View>
      <View accessibilityRole="radiogroup" accessibilityLabel="Colours to start from" style={{ flexDirection: "row", justifyContent: "space-between" }}>
        {[{ hex: "", name: "Curio’s own" }, ...BRAIN_COLORS].map(({ hex, name }) => {
          const on = hex === picked;
          return (
            <Pressable key={name} accessibilityRole="radio" accessibilityLabel={name} accessibilityState={{ checked: on }} hitSlop={4} onPress={() => {
              tick();
              choose(hex);
            }} style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: 22, backgroundColor: hex || own }}>
              {on && <Check color={inkOn(hex || own)} size={22} />}
            </Pressable>
          );
        })}
      </View>
      <ColorPicker value={hsv} onChange={(next) => {
        setHsv(next);
        setPicked(fromHsv(next));
        setTyped(null);
      }} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
        <Avatar person={{ handle: me.handle ?? "", avatar: me.avatar, pro: true, color: picked || null }} size={56} />
        <Txt size={14} tone="soft" style={{ flex: 1 }}>{picked && shine(picked, color.bg).lift > 0 ? "This one is hard to see here, so your brain glows a little." : "Visitors see this colour too, and your picture gets a ring to match."}</Txt>
        <Field accessibilityLabel="Colour code" autoCapitalize="none" autoCorrect={false} maxLength={7} value={typed ?? (picked || own)} onChangeText={(text) => {
          const hex = `#${text.replace(/[^0-9a-f]/gi, "").toLowerCase()}`;
          if (isHex(hex)) choose(hex);
          else setTyped(text);
        }} onBlur={() => setTyped(null)} style={{ width: 106, textAlign: "center" }} />
      </View>
      {error && <Notice alert>{error}</Notice>}
      <Button look="primary" title={me.pro ? "Use this colour" : "Get Pro to keep it"} busy={busy} disabled={picked === (me.brainColor ?? "")} onPress={keep} />
    </StackScreen>
  );
}
