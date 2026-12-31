import { Plus, X } from "lucide-react-native";
import { useState } from "react";
import { Pressable, StyleSheet } from "react-native";
import Animated, { FadeIn, LinearTransition } from "react-native-reanimated";
import type { ConceptStatus } from "@/lib/api";
import { GLIDE } from "@/lib/motion";
import { useColor } from "@/lib/theme";
import { TYPES } from "@/lib/types";
import { TYPE_ICONS } from "./Badges";
import { Txt } from "./ui";

const glide = LinearTransition.duration(GLIDE.duration).easing(GLIDE.easing);

/** The topic's type as a tag, or an outlined one when it has none. Pressing it shows the types to choose from. */
export function TypeTag({ value, onChange }: { value: ConceptStatus; onChange: (value: ConceptStatus) => void }) {
  const color = useColor();
  const [open, setOpen] = useState(false);
  const shown = open ? TYPES : TYPES.filter((type) => type.value === value);
  const typed = value !== "unverified";
  return (
    <Animated.View accessibilityLabel="Type" layout={glide} style={styles.row}>
      {shown.map((type) => {
        const Icon = TYPE_ICONS[type.value];
        const on = type.value === value;
        return (
          <Animated.View key={type.value} layout={glide} entering={FadeIn.duration(220)}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={open ? type.label : `Type: ${type.label}. Change`}
              accessibilityState={{ selected: on, expanded: open }}
              hitSlop={5}
              onPress={() => {
                setOpen(!open);
                if (open && !on) onChange(type.value);
              }}
              style={[styles.chip, { backgroundColor: color[type.value], borderWidth: 2, borderColor: open && on ? color.ink : color[type.value] }]}
            >
              <Icon color={color[`${type.value}Tint`]} size={14} />
              <Txt bold size={13} tone={`${type.value}Tint`}>{type.label}</Txt>
            </Pressable>
          </Animated.View>
        );
      })}
      {!open && !typed && (
        <Pressable accessibilityRole="button" accessibilityLabel="Add a type" hitSlop={5} onPress={() => setOpen(true)} style={[styles.chip, { borderWidth: 1, borderStyle: "dashed", borderColor: color.muted }]}>
          <Plus color={color.muted} size={14} />
          <Txt bold size={13} tone="muted">Type</Txt>
        </Pressable>
      )}
      {open && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={typed ? "No type" : "Close types"}
          hitSlop={5}
          onPress={() => {
            setOpen(false);
            if (typed) onChange("unverified");
          }}
          style={[styles.chip, { paddingHorizontal: 4 }]}
        >
          <X color={color.muted} size={16} />
          {typed && <Txt size={13} tone="muted">No type</Txt>}
        </Pressable>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 },
  chip: { minHeight: 34, flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 17, paddingHorizontal: 10 },
});
