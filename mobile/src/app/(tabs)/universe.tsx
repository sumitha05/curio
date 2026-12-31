import { Feather } from "lucide-react-native";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Keyboard, Pressable, StyleSheet, View } from "react-native";
import { GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures } from "react-native-gesture-handler";
import Animated, { type SharedValue, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { Brain } from "@/components/Brain";
import { MatchList } from "@/components/ConceptPicker";
import { TopicSheet } from "@/components/TopicSheet";
import { Empty, Field, Loading, Notice, Title, Txt } from "@/components/ui";
import { type Graph, type GraphNode, messageFor, useApi } from "@/lib/api";
import { iosSpring } from "@/lib/motion";
import { brainSurface, clarity, facing, lineBetween, type Place, type Pose, project, reachOf, REST, REST_TILT, topicLayer } from "@/lib/orbit";
import { randomTopic } from "@/lib/random-topic";
import { useTabBarSpace } from "@/lib/tab-bar";
import { findable } from "@/lib/tags";
import { makeStyles, useColor } from "@/lib/theme";

const MIN_ZOOM = 0.2;
const MAX_ZOOM = 2.5;
const EDGE = 40; // room around the outermost topics
const LINE = 100; // each line is drawn this long, then stretched

export default function Universe() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { data, error, reload } = useApi<Graph>("/universe");
  const [selection, setSelection] = useState<{ id: string } | null>(null); // a new object each time, so choosing it again brings it back to the front
  const [covered, setCovered] = useState(0); // how much of the map the sheet covers
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const matches = q ? (data?.concepts ?? []).filter((c) => findable(c, q)).slice(0, 6) : [];
  const selected = data?.concepts.find((c) => c.id === selection?.id);

  const select = useCallback((id: string | null) => setSelection(id ? { id } : null), []);
  const close = useCallback(() => setSelection(null), []);
  function goTo(id: string) {
    setSelection({ id });
    setQuery("");
    Keyboard.dismiss();
  }

  const lastRandom = useRef<string | null>(null);
  function openRandom() {
    lastRandom.current = randomTopic(data?.concepts ?? [], lastRandom.current);
    if (lastRandom.current) goTo(lastRandom.current);
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={{ zIndex: 1, gap: 10, paddingHorizontal: 20, paddingTop: insets.top + 12, paddingBottom: 10 }}>
        <Title>Brain</Title>
        {data && data.concepts.length > 0 && (
          <View>
            <Field accessibilityLabel="Find a concept" placeholder="Find a concept or #tag" value={query} onChangeText={setQuery} autoCorrect={false} />
            {matches.length > 0 && (
              <View style={styles.matches}>
                <MatchList matches={matches.map((m) => ({ ...m, shortDescription: m.tags.map((tag) => `#${tag}`).join(" ") }))} onPick={(match) => goTo(match.id)} />
              </View>
            )}
          </View>
        )}
        {data && error ? <Notice alert>{messageFor(error)}</Notice> : null}
      </View>
      {!data && (
        <View style={{ padding: 20 }}>
          <Loading error={error} retry={reload} />
        </View>
      )}
      {data?.concepts.length === 0 && (
        <View style={{ padding: 20 }}>
          <Empty>Your brain is empty. Tap + to capture the first thing you find, and it appears here.</Empty>
        </View>
      )}
      {data && data.concepts.length > 0 && <GraphCanvas graph={data} selection={selection} covered={covered} onSelect={select} onBrainTap={openRandom} />}
      {data && <TopicSheet graph={data} selected={selected} onGo={goTo} onClose={close} onHeight={setCovered} />}
    </View>
  );
}

function GraphCanvas({ graph, selection, covered, onSelect, onBrainTap }: { graph: Graph; selection: { id: string } | null; covered: number; onSelect: (id: string | null) => void; onBrainTap: () => void }) {
  const [view, setView] = useState({ width: 0, height: 0 });
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const zoom = useSharedValue(1);
  const pose = useSharedValue<Pose>(REST); // how far the brain is turned, and everything with it
  const tabBarSpace = useTabBarSpace();
  const selectedId = selection?.id ?? null;

  const { topics, lines, reach, size } = useMemo(() => {
    const connected = new Set(graph.relationships.flatMap((r) => [r.source, r.target]));
    const topics = graph.concepts.map((c) => ({ ...c, linked: c.isMaster || connected.has(c.id) }));
    const places = new Map(topics.map((t) => [t.id, t]));
    const lines = [
      ...topics.filter((t) => t.isMaster).map((t) => ({ id: `brain-${t.id}`, ends: [t.id], from: brainSurface(t), to: placeOf(t) })),
      ...graph.relationships.flatMap((r) => {
        const from = places.get(r.source);
        const to = places.get(r.target);
        return from && to && from !== to ? [{ id: r.id, ends: [r.source, r.target], from: placeOf(from), to: placeOf(to) }] : [];
      }),
    ];
    const reach = reachOf(topics, graph.brain);
    // Touches only count inside the box, so it is big enough for whatever swings to the front.
    return { topics, lines, reach, size: Math.max(reach.across, reach.up) * 3 };
  }, [graph]);

  // Everything in view with the brain in the middle, without shrinking it until it can't be read.
  // A chosen topic comes to the front and moves to the middle instead.
  const chosen = useMemo(() => {
    const topic = selection && topics.find((t) => t.id === selection.id);
    return topic ? { topic, angle: facing(topic) } : null;
  }, [selection, topics]);
  useEffect(() => {
    if (!view.width || !view.height) return;
    const all = Math.min(1.1, Math.max(0.65, Math.min(view.width / (reach.across * 2 + EDGE), (view.height - tabBarSpace) / (reach.up * 2 + EDGE))));
    const height = view.height - Math.max(tabBarSpace, chosen ? covered : 0); // what is left in view
    const next = chosen ? Math.max(0.9, all) : all;
    const down = chosen ? project(chosen.topic, { turn: chosen.angle, tilt: REST_TILT }).y : 0;
    zoom.value = withSpring(next, iosSpring);
    x.value = withSpring(view.width / 2 - (size / 2) * next, iosSpring);
    y.value = withSpring(height / 2 - (size / 2 + down) * next, iosSpring);
  }, [view, reach, size, chosen, covered, tabBarSpace, x, y, zoom]);

  // Which lines and topics are behind the brain: "1" for each one that is.
  const [behind, setBehind] = useState("");
  useAnimatedReaction(
    () => [...lines.map((l) => lineBetween(l.from, l.to, pose.value).depth), ...topics.map((t) => project(t, pose.value).depth)].map((depth) => (depth < 0 ? "1" : "0")).join(""),
    (now, before) => {
      if (now !== before) scheduleOnRN(setBehind, now);
    },
  );
  const layer = (back: boolean) => (
    <>
      {lines.map((line, i) => (behind[i] === "1") === back && <MapLine key={line.id} from={line.from} to={line.to} active={selectedId !== null && line.ends.includes(selectedId)} middle={size / 2} reach={reach.across} pose={pose} />)}
      {topics.map((topic, i) => (behind[lines.length + i] === "1") === back && <MapTopic key={topic.id} topic={topic} active={topic.id === selectedId} middle={size / 2} reach={reach.across} pose={pose} onSelect={onSelect} />)}
    </>
  );

  const pan = usePanGesture({
    minDistance: 6,
    onUpdate: (event) => {
      "worklet";
      // The brain's middle stays in view, so the map can't get lost.
      const middle = (size / 2) * zoom.value;
      x.value = Math.min(view.width, Math.max(0, x.value + event.changeX + middle)) - middle;
      y.value = Math.min(view.height, Math.max(0, y.value + event.changeY + middle)) - middle;
    },
  });
  const pinch = usePinchGesture({
    onUpdate: (event) => {
      "worklet";
      const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom.value * event.scaleChange));
      const ratio = next / zoom.value;
      // Keep the point between the fingers still.
      x.value = event.focalX - (event.focalX - x.value) * ratio;
      y.value = event.focalY - (event.focalY - y.value) * ratio;
      zoom.value = next;
    },
  });
  const gesture = useSimultaneousGestures(pan, pinch);
  const moved = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { translateY: y.value }, { scale: zoom.value }] }));

  return (
    <GestureDetector gesture={gesture}>
      <View
        collapsable={false}
        style={{ flex: 1, overflow: "hidden" }}
        onLayout={({ nativeEvent: { layout } }) => setView({ width: layout.width, height: layout.height })}
      >
        <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={() => onSelect(null)} />
        <Animated.View pointerEvents="box-none" style={[{ position: "absolute", width: size, height: size, transformOrigin: "0 0" }, moved]}>
          {/* The brain keeps a layer of its own: putting topics in a new order beside it would make Android start its drawing over.
              Each layer has a zIndex, which keeps the order of its topics to itself. */}
          <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: 1 }]}>{layer(true)}</View>
          <View style={{ position: "absolute", left: (size - graph.brain.width) / 2, top: (size - graph.brain.height) / 2, zIndex: 2 }}>
            <Brain {...graph.brain} onTap={onBrainTap} pose={pose} facing={chosen} />
          </View>
          <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: 3 }]}>{layer(false)}</View>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const placeOf = ({ x, y, z }: Place): Place => ({ x, y, z });

type Turning = { active: boolean; middle: number; reach: number; pose: SharedValue<Pose> };

const MapLine = memo(function MapLine({ from, to, active, middle, reach, pose }: Turning & { from: Place; to: Place }) {
  const color = useColor();
  const line = useDerivedValue(() => lineBetween(from, to, pose.value));
  const spot = useAnimatedStyle(() => ({
    opacity: clarity(line.value.depth, reach),
    transform: [{ translateX: line.value.x }, { translateY: line.value.y }, { rotate: `${line.value.angle}rad` }, { scaleX: line.value.length / LINE }],
  }));
  const thick = active ? 2 : 1.5;
  return <Animated.View pointerEvents="none" style={[{ position: "absolute", left: middle - LINE / 2, top: middle - thick / 2, width: LINE, height: thick, backgroundColor: active ? color.accent : color.line }, spot]} />;
});

const MapTopic = memo(function MapTopic({ topic, active, middle, reach, pose, onSelect }: Turning & { topic: GraphNode & { linked: boolean }; onSelect: (id: string | null) => void }) {
  const styles = useStyles();
  const color = useColor();
  const { title, isMaster, linked, width, height } = topic;
  const personal = topic.status === "personal";
  const tone = active ? "onFill" : personal ? "personal" : linked ? "ink" : "muted";
  const place = placeOf(topic);
  const at = useDerivedValue(() => project(place, pose.value));
  const spot = useAnimatedStyle(() => ({ transform: [{ translateX: at.value.x }, { translateY: at.value.y }, { scale: at.value.scale }] }));
  const layer = useAnimatedStyle(() => ({ zIndex: active ? 99 : topicLayer(at.value.depth, reach) })); // on its own, as it seldom changes
  const faded = useAnimatedStyle(() => ({ opacity: active ? 1 : clarity(at.value.depth, reach) }));
  return (
    <Animated.View style={[styles.spot, { left: middle - width / 2, top: middle - height / 2, width, height }, spot, layer]}>
      <Pressable accessibilityRole="button" accessibilityLabel={personal ? `${title}, Personal view` : title} accessibilityState={{ selected: active }} onPress={() => onSelect(topic.id)} style={{ flex: 1 }}>
        <Animated.View style={[styles.topic, !linked && styles.loose, personal && styles.personal, active && styles.active, faded]}>
          {personal && <Feather color={color[tone]} size={14} />}
          <Txt bold={active || isMaster} size={14} tone={tone} numberOfLines={1} allowFontScaling={false} style={{ flexShrink: 1 }}>
            {title}
          </Txt>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
});

const useStyles = makeStyles((color) =>
  StyleSheet.create({
    matches: { position: "absolute", top: "100%", left: 0, right: 0, marginTop: 4 },
    spot: { position: "absolute", borderRadius: 22, backgroundColor: color.bg }, // hides what is behind a faded topic
    topic: { flex: 1, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", borderRadius: 22, paddingHorizontal: 10, backgroundColor: color.tint },
    loose: { backgroundColor: "transparent", borderWidth: 1, borderStyle: "dashed", borderColor: color.line },
    personal: { backgroundColor: color.personalTint, borderWidth: 0 },
    active: { backgroundColor: color.fill, borderWidth: 0 },
  }),
);
