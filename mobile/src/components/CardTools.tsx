import { Check } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { useColor } from "@/lib/theme";
import { tick } from "@/lib/touch";
import { Choice } from "./Choice";
import type { CardStyle, Shape } from "./ShareCard";

/** The look and shape of a picture to share. */
export function CardTools({ looks, look, onLook, shape, onShape }: { looks: CardStyle[]; look: CardStyle; onLook: (id: string) => void; shape?: Shape; onShape?: (shape: Shape) => void }) {
  const color = useColor();
  return (
    <View style={{ gap: 18 }}>
      <View accessibilityRole="radiogroup" accessibilityLabel="Look" style={{ flexDirection: "row", justifyContent: "center", gap: 16 }}>
        {looks.map((one) => (
          <Pressable key={one.id} accessibilityRole="radio" accessibilityLabel={one.name} accessibilityState={{ checked: one.id === look.id }} hitSlop={4} onPress={() => {
            tick();
            onLook(one.id);
          }} style={{ width: 46, height: 46, alignItems: "center", justifyContent: "center", borderRadius: 23, borderWidth: 2, borderColor: one.id === look.id ? color.accent : color.line, backgroundColor: one.back }}>
            {one.id === look.id && <Check color={one.ink} size={20} />}
          </Pressable>
        ))}
      </View>
      {shape && onShape && <Choice bare label="Shape" options={[{ value: "post", label: "Post" }, { value: "story", label: "Story" }]} value={shape} onChange={onShape} />}
    </View>
  );
}
