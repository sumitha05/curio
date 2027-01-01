import { Square } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { type SharedValue, useAnimatedStyle, withTiming } from "react-native-reanimated";
import { makeStyles, useColor } from "@/lib/theme";
import { LEVELS, type Voice } from "@/lib/voice";
import { Txt } from "./ui";

/** Shown while Curio listens: dots that move with your voice, and a button to stop. With `showWords` also what was heard so far. */
export function VoiceBar({ voice, showWords }: { voice: Voice; showWords?: boolean }) {
  const color = useColor();
  const styles = useStyles();
  return (
    <View style={{ gap: 10 }}>
      {showWords && voice.words !== "" && <Txt tone="soft" style={{ lineHeight: 22 }}>{voice.words}</Txt>}
      <View style={styles.bar}>
        <View accessible accessibilityLiveRegion="polite" accessibilityLabel="Listening" style={styles.dots}>
          {Array.from({ length: LEVELS }, (_, i) => <Dot key={i} index={i} levels={voice.levels} />)}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Stop listening" hitSlop={6} onPress={voice.stop} style={({ pressed }) => [styles.stop, pressed && { opacity: 0.8 }]}>
          <Square color={color.onFill} fill={color.onFill} size={15} />
        </Pressable>
      </View>
    </View>
  );
}

function Dot({ index, levels }: { index: number; levels: SharedValue<number[]> }) {
  const color = useColor();
  const moved = useAnimatedStyle(() => {
    const level = levels.value[index] ?? 0;
    return { opacity: withTiming(0.35 + level * 0.65, { duration: 90 }), transform: [{ scaleY: withTiming(1 + level * 6, { duration: 90 }) }] };
  });
  return <Animated.View style={[{ width: 5, height: 5, borderRadius: 2.5, backgroundColor: color.accent }, moved]} />;
}

const useStyles = makeStyles((color) =>
  StyleSheet.create({
    bar: { flexDirection: "row", alignItems: "center", gap: 14, height: 56, paddingLeft: 18, paddingRight: 8, borderRadius: 28, backgroundColor: color.tint },
    dots: { flex: 1, height: 40, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    stop: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: color.fill },
  }),
);
