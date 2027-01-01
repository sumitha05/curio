import { Image } from "expo-image";
import { createContext, type ReactNode, use, useEffect, useState } from "react";
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from "react-native";
import Animated, { Easing, interpolate, type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSpring, withTiming } from "react-native-reanimated";
import { imageSource } from "@/lib/api";
import type { RecapTopic } from "@/lib/recap";
import { font } from "@/lib/theme";
import { Cover, DotArt, Fade } from "./Dots";

// What moves on the pages of a recap. Nothing here moves for someone who turned animations off: it is simply there.

/** Whether the page has been opened. Its parts wait for that, and then come in one after the other. */
export const Opened = createContext(false);
const SOFT = Easing.bezier(0.22, 1, 0.36, 1);

/** From 0 to 1 once the page opens. */
function useArrival(delay: number, duration = 900) {
  const open = use(Opened);
  const still = useReducedMotion();
  const arrived = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (still) arrived.value = 1;
    else if (open) arrived.value = withDelay(delay, withTiming(1, { duration, easing: SOFT }));
  }, [open, still, arrived, delay, duration]);
  return arrived;
}

/** Something that floats up into its place, in its turn. */
export function Rise({ order = 0, style, children }: { order?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const arrived = useArrival(120 + order * 130);
  const moving = useAnimatedStyle(() => ({ opacity: Math.min(1, arrived.value * 1.4), transform: [{ translateY: (1 - arrived.value) * 44 }] }));
  return <Animated.View style={[style, moving]}>{children}</Animated.View>;
}

/** Words on a page. */
export function Line({ order, size, display, soft, children }: { order: number; size: number; display?: boolean; soft?: boolean; children: ReactNode }) {
  return (
    <Rise order={order}>
      <Text maxFontSizeMultiplier={1.15} style={{ fontFamily: display ? font.display : font.bold, fontSize: size, lineHeight: Math.round(size * (display ? 1.02 : 1.4)), letterSpacing: display ? 0.5 : 0, color: soft ? "#d5dcf3" : "#ffffff" }}>{children}</Text>
    </Rise>
  );
}

/** A number that counts up once its page opens. */
export function Count({ to, order, size }: { to: number; order: number; size: number }) {
  const open = use(Opened);
  const still = useReducedMotion();
  const [now, setNow] = useState(still ? to : 0);
  useEffect(() => {
    if (!open || still) return;
    const start = Date.now() + 150 + order * 130;
    const length = Math.min(1500, 500 + to * 30);
    let frame = requestAnimationFrame(function next() {
      const part = Math.min(1, Math.max(0, (Date.now() - start) / length));
      setNow(Math.round(to * (1 - (1 - part) ** 3)));
      if (part < 1) frame = requestAnimationFrame(next);
    });
    return () => {
      cancelAnimationFrame(frame);
      setNow(to);
    };
  }, [open, still, to, order]);
  return (
    <View accessible accessibilityLabel={String(to)}>
      <Line order={order} size={size} display>{String(now)}</Line>
    </View>
  );
}

/** Goes back and forth between 0 and 1, slowly, for as long as the page is there. */
function useSway(duration: number) {
  const still = useReducedMotion();
  const sway = useSharedValue(0);
  useEffect(() => {
    if (!still) sway.value = withRepeat(withTiming(1, { duration, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [still, sway, duration]);
  return sway;
}

/** A picture that fills the top of a page and very slowly comes closer. */
export function SlowZoom({ topic, width, height, into }: { topic: RecapTopic; width: number; height: number; into: string }) {
  const sway = useSway(16000);
  const closer = useAnimatedStyle(() => ({ transform: [{ scale: interpolate(sway.value, [0, 1], [1.02, 1.16]) }, { translateX: interpolate(sway.value, [0, 1], [0, -10]) }] }));
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width, height, overflow: "hidden" }}>
      <Animated.View style={closer}>
        {topic.image ? <Cover topic={topic} width={Math.round(width)} height={Math.round(height)} atOnce /> : <Cover topic={{ ...topic, isMaster: true, status: "unverified" }} width={Math.round(width)} height={Math.round(height)} gap={15} />}
      </Animated.View>
      <Fade into={into} from={25} />
    </View>
  );
}

/** Dots behind a page, which slowly grow and shrink like breathing. */
export function Breathing({ words, form, width, height }: { words: string; form: "ripple" | "weave" | "burst" | "spiral"; width: number; height: number }) {
  const sway = useSway(9000);
  const breathe = useAnimatedStyle(() => ({ opacity: interpolate(sway.value, [0, 1], [0.22, 0.42]), transform: [{ scale: interpolate(sway.value, [0, 1], [1.05, 1.22]) }, { rotate: `${interpolate(sway.value, [0, 1], [-3, 4])}deg` }] }));
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width, height }}>
      <Animated.View style={breathe}>
        <DotArt words={words} form={form} width={Math.round(width)} height={Math.round(height)} gap={17} color="#a3b4ff" vanish />
      </Animated.View>
    </View>
  );
}

const TILE = { width: 138, height: 172, gap: 12 };

/** Topics as pictures in two rows that glide past in opposite directions. */
export function Gliding({ topics, screen }: { topics: RecapTopic[]; screen: number }) {
  const half = Math.ceil(topics.length / 2);
  const rows = topics.length < 4 ? [topics] : [topics.slice(0, half), topics.slice(half)];
  return (
    <Rise style={{ gap: TILE.gap, marginHorizontal: -28, paddingBottom: 34 }}>
      {rows.map((row, i) => <GlidingRow key={i} topics={row} back={i === 1} screen={screen} />)}
    </Rise>
  );
}

function GlidingRow({ topics, back, screen }: { topics: RecapTopic[]; back: boolean; screen: number }) {
  const still = useReducedMotion();
  // Enough to fill the screen, and then the same again, so the start can follow the end without a seam.
  const step = TILE.width + TILE.gap;
  const once = Array.from({ length: Math.ceil((screen + step) / (step * topics.length)) }, () => topics).flat();
  const length = once.length * step;
  const along = useSharedValue(0);
  useEffect(() => {
    if (!still) along.value = withRepeat(withTiming(1, { duration: length * 42, easing: Easing.linear }), -1);
  }, [still, along, length]);
  const glide = useAnimatedStyle(() => ({ transform: [{ translateX: -length * (back ? 1 - along.value : along.value) }] }));
  return (
    <Animated.View style={[{ flexDirection: "row", gap: TILE.gap, width: length * 2 }, glide]}>
      {[...once, ...once].map((topic, i) => (
        <View key={i} style={{ width: TILE.width, height: TILE.height, justifyContent: "flex-end", overflow: "hidden", borderRadius: 20, backgroundColor: "#0d1017" }}>
          <View style={StyleSheet.absoluteFill}>
            {topic.image ? <Image source={imageSource(topic.image)} style={StyleSheet.absoluteFill} contentFit="cover" /> : <DotArt words={topic.title} width={TILE.width} height={TILE.height - 30} gap={10} color={topic.status === "personal" ? "#ff9fc0" : "#a3b4ff"} />}
            <Fade into="#0d1017" from={35} />
          </View>
          <Text allowFontScaling={false} numberOfLines={2} style={{ padding: 12, fontFamily: font.display, fontSize: 21, lineHeight: 22, letterSpacing: 0.4, color: "#ffffff" }}>{topic.title}</Text>
        </View>
      ))}
    </Animated.View>
  );
}

/** Photos dealt onto the page one by one, like prints on a table. */
export function Prints({ ids, width }: { ids: string[]; width: number }) {
  const size = Math.round(Math.min(190, width * 0.5));
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={ids.length === 1 ? "A photo from your notes" : `${ids.length} photos from your notes`} style={{ height: size * 1.42, marginBottom: 26 }}>
      {ids.map((id, i) => <Print key={id} id={id} size={size} order={i} left={ids.length === 1 ? (width - size) / 2 : ((width - size) * i) / (ids.length - 1)} turn={[-8, 5, -3, 9, -6, 4][i % 6]} drop={[0, 34, 8, 46, 14, 30][i % 6]} />)}
    </View>
  );
}

function Print({ id, size, order, left, turn, drop }: { id: string; size: number; order: number; left: number; turn: number; drop: number }) {
  const open = use(Opened);
  const still = useReducedMotion();
  const arrived = useSharedValue(still ? 1 : 0);
  const sway = useSway(5200 + order * 700);
  useEffect(() => {
    if (still) arrived.value = 1;
    else if (open) arrived.value = withDelay(200 + order * 170, withSpring(1, { mass: 1, damping: 17, stiffness: 90 }));
  }, [open, still, arrived, order]);
  const moving = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, arrived.value * 2)),
    transform: [{ translateY: (1 - arrived.value) * -140 + sway.value * 7 }, { rotate: `${turn + (1 - arrived.value) * 22 + sway.value * 1.6}deg` }, { scale: 1.25 - 0.25 * arrived.value }],
  }));
  return (
    <Animated.View style={[{ position: "absolute", left, top: drop, width: size, height: size * 1.14, padding: 7, borderRadius: 12, backgroundColor: "#ffffff", boxShadow: "0 8px 24px #00000066" }, moving]}>
      <Image source={imageSource(id)} style={{ flex: 1, borderRadius: 7, backgroundColor: "#d8dde8" }} contentFit="cover" />
    </Animated.View>
  );
}

/** Uncovers what is in it, from the left or from the top, as if it is being filled in day by day. */
export function FilledIn({ width, height, down, children }: { width: number; height: number; down?: boolean; children: ReactNode }) {
  const arrived = useArrival(250, 1700);
  const shown = useAnimatedStyle(() => (down ? { width, height: height * arrived.value } : { width: width * arrived.value, height }));
  return (
    <View style={{ width, height }}>
      <Animated.View style={[{ overflow: "hidden" }, shown]}>
        <View style={{ width, height }}>{children}</View>
      </Animated.View>
    </View>
  );
}

/** A page that melts into the next one: it stays nearly in place while it fades, so no edge shows between the two. */
export function Page({ index, offset, width, behind, children }: { index: number; offset: SharedValue<number>; width: number; behind?: ReactNode; children: ReactNode }) {
  const moving = useAnimatedStyle(() => {
    const away = offset.value - index; // 0 when it is in front
    const far = Math.min(1, Math.abs(away));
    return { opacity: Math.max(0, 1 - far * 1.7), transform: [{ translateX: away * width * 0.72 }, { scale: away > 0 ? 1 + far * 0.1 : 1 - far * 0.1 }] };
  });
  // What is behind goes sooner, before the page's colour has changed much.
  const leaving = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - Math.abs(offset.value - index) * 3) }));
  return (
    <Animated.View style={[{ flex: 1 }, moving]}>
      {behind && <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, leaving]}>{behind}</Animated.View>}
      {children}
    </Animated.View>
  );
}
