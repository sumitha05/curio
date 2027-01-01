import { Image } from "expo-image";
import { memo } from "react";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";
import { type ConceptStatus, imageSource } from "@/lib/api";
import { DOT_SET, type Form, halftone } from "@/lib/halftone";
import { useColor } from "@/lib/theme";

/** A picture made of dots. The same words always give the same one. With `vanish` the dots fade away towards the bottom. */
export const DotArt = memo(function DotArt({ words, width, height, gap = 9, color, form, vanish }: { words: string; width: number; height: number; gap?: number; color: string; form?: Form; vanish?: boolean }) {
  const { strong, faint } = halftone(words, width, height, gap, form);
  return (
    <Svg width={width} height={height} pointerEvents="none" accessible={false}>
      {vanish && (
        <Defs>
          <LinearGradient id="vanish" gradientUnits="userSpaceOnUse" x1={0} y1={height * 0.3} x2={0} y2={height}>
            <Stop offset={0} stopColor={color} />
            <Stop offset={1} stopColor={color} stopOpacity={0} />
          </LinearGradient>
        </Defs>
      )}
      <Path d={faint} fill={vanish ? "url(#vanish)" : color} opacity={0.4} />
      <Path d={strong} fill={vanish ? "url(#vanish)" : color} opacity={0.9} />
    </Svg>
  );
});

export type Covered = { title: string; image?: string | null; dots?: string | null; status: ConceptStatus; isMaster: boolean; exploreLater?: boolean };

/** The colours of a topic's cover: someone's own view is pink, Master topics are blue, and the rest stays quiet. A Rabbit Hole is a blue spiral. */
export function useCoverColors() {
  const color = useColor();
  return ({ status, isMaster, exploreLater }: Covered) =>
    exploreLater ? { back: color.panel, dots: color.accent } : status === "personal" ? { back: color.personalTint, dots: color.personal } : isMaster ? { back: color.tint, dots: color.accent } : { back: color.raised, dots: color.muted };
}

/** A topic's image, or dots when it has none: a pattern from the set, or else its own. `atOnce` leaves out the fade, for an image that was already on screen. */
export function Cover({ topic, width, height, gap, atOnce, style }: { topic: Covered; width: number; height: number; gap?: number; atOnce?: boolean; style?: StyleProp<ViewStyle> }) {
  const color = useColor();
  const { back, dots } = useCoverColors()(topic);
  const chosen = DOT_SET.find(({ id }) => id === topic.dots);
  return (
    <View style={[{ width, height, overflow: "hidden", backgroundColor: topic.image ? color.raised : back }, style]}>
      {topic.image ? <Image source={imageSource(topic.image)} recyclingKey={topic.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={atOnce ? 0 : 180} /> : <DotArt words={chosen?.words ?? topic.title} width={width} height={height} gap={gap} color={dots} form={chosen?.form ?? (topic.exploreLater ? "hole" : undefined)} />}
    </View>
  );
}

/** Fades what is behind it into a colour, from the top down. `from` is where the fade starts, and `least` keeps some of what is behind it in view, from "00" to "ff". */
export function Fade({ into, from = 0, least = "ff", style }: { into: string; from?: number; least?: string; style?: StyleProp<ViewStyle> }) {
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { experimental_backgroundImage: `linear-gradient(to bottom, ${into}00 ${from}%, ${into}${least === "ff" ? "b8" : "99"} ${from + (100 - from) * 0.55}%, ${into}${least} 100%)` }, style]} />;
}

// A dot with two rings around it.
const SPOTS = [0, 1, 2].flatMap((ring) =>
  Array.from({ length: ring === 0 ? 1 : ring * 6 }, (_, i) => {
    const angle = (i / (ring * 6 || 1)) * Math.PI * 2;
    return { ring, x: Math.cos(angle) * ring * 13, y: Math.sin(angle) * ring * 13 };
  }),
);
const beat = { "0%": { opacity: 0.2, transform: [{ scale: 0.45 }] }, "35%": { opacity: 1, transform: [{ scale: 1 }] }, "100%": { opacity: 0.2, transform: [{ scale: 0.45 }] } } as const;

/** Shown while something loads: a ripple through a few dots, like a touch on the brain. */
export function DotLoader() {
  const color = useColor();
  const still = useReducedMotion();
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel="Loading" style={{ alignSelf: "center", width: 64, height: 64, margin: 32 }}>
      {SPOTS.map(({ ring, x, y }, i) => (
        <Animated.View
          key={i}
          style={[
            { position: "absolute", left: 32 - 4.5 + x, top: 32 - 4.5 + y, width: 9, height: 9, borderRadius: 5, backgroundColor: color.accent, opacity: still ? 0.8 - ring * 0.25 : 0.2 },
            !still && { animationName: beat, animationDuration: "1300ms", animationDelay: `${ring * 170}ms`, animationIterationCount: "infinite", animationTimingFunction: "ease-in-out" },
          ]}
        />
      ))}
    </View>
  );
}
