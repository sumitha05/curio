import { useEffect, useRef } from "react";
import { type LayoutRectangle, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { interpolateColor, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming } from "react-native-reanimated";
import { GLIDE } from "@/lib/motion";
import { makeStyles, useColor } from "@/lib/theme";
import { tick } from "@/lib/touch";
import { Label, Txt } from "./ui";

type Option<T> = { value: T; label: string; hint?: string };

const Words = Animated.createAnimatedComponent(Txt);

/** A row of options where exactly one is on. Its highlight glides like the bottom bar's. `bare` leaves out the label, which is still read aloud. */
export function Choice<T extends string | boolean>({ label, bare, options, value, onChange }: { label: string; bare?: boolean; options: Option<T>[]; value: T; onChange: (value: T) => void }) {
  const styles = useStyles();
  const three = options.length === 3;
  const { fontScale } = useWindowDimensions();
  const oneRow = three && fontScale <= 1.3; // bigger words may need a second row
  const spots = useRef(new Map<T, LayoutRectangle>());
  const spot = useSharedValue<LayoutRectangle | null>(null);
  useEffect(() => {
    const next = spots.current.get(value);
    if (next && spot.value) spot.value = withTiming(next, GLIDE);
  }, [value, spot]);
  const highlight = useAnimatedStyle(() =>
    spot.value ? { opacity: 1, width: spot.value.width, height: spot.value.height, transform: [{ translateX: spot.value.x }, { translateY: spot.value.y }] } : { opacity: 0 },
  );
  return (
    <View style={{ gap: 8 }}>
      {!bare && <Label>{label}</Label>}
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[styles.row, oneRow && { flexWrap: "nowrap" }]}>
        <Animated.View pointerEvents="none" style={[styles.highlight, highlight]} />
        {options.map((option) => (
          <Pressable
            key={String(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: option.value === value }}
            onPress={() => {
              tick();
              onChange(option.value);
            }}
            onLayout={({ nativeEvent: { layout } }) => {
              spots.current.set(option.value, layout);
              if (option.value === value) spot.value = layout; // straight there: the row is new, or has changed shape
            }}
            style={[styles.option, three && { flexBasis: oneRow ? 0 : "30%", paddingHorizontal: 4 }]}
          >
            <OptionText {...option} on={option.value === value} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function OptionText({ label, hint, on }: { label: string; hint?: string; on: boolean }) {
  const color = useColor();
  const lit = useDerivedValue(() => withTiming(on ? 1 : 0, GLIDE));
  const main = useAnimatedStyle(() => ({ color: interpolateColor(lit.value, [0, 1], [color.muted, color.onFill]) }));
  const small = useAnimatedStyle(() => ({ color: interpolateColor(lit.value, [0, 1], [color.muted, color.onFillSoft]) }));
  return (
    <>
      <Words bold size={14} style={[{ textAlign: "center" }, main]}>{label}</Words>
      {hint && <Words size={12} style={[{ textAlign: "center" }, small]}>{hint}</Words>}
    </>
  );
}

/** Master or Child, at the top of a topic. */
export function TopicKind({ isMaster, onChange }: { isMaster: boolean; onChange: (isMaster: boolean) => void }) {
  return (
    <Choice
      bare
      label="Topic type"
      value={isMaster}
      onChange={onChange}
      options={[
        { value: true, label: "Master topic" },
        { value: false, label: "Child topic" },
      ]}
    />
  );
}

const useStyles = makeStyles((color) =>
  StyleSheet.create({
    highlight: { position: "absolute", left: 0, top: 0, borderRadius: 14, backgroundColor: color.fill },
    row: { flexDirection: "row", flexWrap: "wrap", gap: 4, borderRadius: 18, padding: 4, backgroundColor: color.field },
    option: { flexGrow: 1, flexBasis: "40%", minHeight: 48, alignItems: "center", justifyContent: "center", borderRadius: 14, paddingHorizontal: 8, paddingVertical: 8 },
  }),
);
