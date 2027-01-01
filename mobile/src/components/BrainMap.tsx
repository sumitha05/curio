import { Feather, Rabbit } from "lucide-react-native";
import { memo, useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures } from "react-native-gesture-handler";
import Animated, { type SharedValue, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import type { Graph, GraphNode, Planet } from "@/lib/api";
import { mainTopics, withChosen } from "@/lib/in-view";
import { iosSpring } from "@/lib/motion";
import { adrift, brainSurface, clarity, facing, lineBetween, type Place, type Pose, project, reachOf, REST, REST_TILT, topicLayer } from "@/lib/orbit";
import { makeStyles, useColor } from "@/lib/theme";
import { tap } from "@/lib/touch";
import { Brain } from "./Brain";
import { NewDot } from "./NewDot";
import { Avatar } from "./People";
import { Txt } from "./ui";

const MIN_ZOOM = 0.2;
const MAX_ZOOM = 2.5;
const EDGE = 40; // room around the outermost topics
const LINE = 100; // each line is drawn this long, then stretched

const NOBODY: Planet[] = [];
const ORBIT = 196; // how far out the brains someone follows circle
const MOST_PLANETS = 8;

/** Evenly around the brain on a slanted path, so they pass in front of it and behind it as it turns. */
const pathOf = (i: number, count: number): Place => {
  const angle = (i / count) * Math.PI * 2 + 0.5;
  return { x: Math.cos(angle) * ORBIT, y: Math.cos(angle) * 46 - 30, z: Math.sin(angle) * ORBIT };
};

/** A brain with its topics around it, to move, zoom and turn. The brains in `orbit` circle it like small planets. `space` is what covers its lower end. */
export function BrainMap({ graph, selection, covered, space, orbit = NOBODY, onVisit, onSelect, onBrainTap, landed = 0, onLand = null }: { graph: Graph; selection: { id: string } | null; covered: number; space: number; orbit?: Planet[]; onVisit?: (handle: string) => void; onSelect: (id: string | null) => void; onBrainTap: () => void; landed?: number; onLand?: (() => void) | null }) {
  const [view, setView] = useState({ width: 0, height: 0 });
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const zoom = useSharedValue(1);
  const pose = useSharedValue<Pose>(REST); // how far the brain is turned, and everything with it
  const selectedId = selection?.id ?? null;

  const main = useMemo(() => mainTopics(graph.concepts, graph.relationships), [graph]);
  const { reach, size } = useMemo(() => {
    const reach = reachOf(main ? graph.concepts.filter((c) => main.has(c.id)) : graph.concepts, graph.brain);
    // Touches only count inside the box, so it is big enough for whatever swings to the front.
    return { reach, size: Math.max(reach.across, reach.up) * 3 };
  }, [graph, main]);
  const { topics, lines } = useMemo(() => {
    const shown = withChosen(main, selectedId, graph.concepts, graph.relationships);
    const connected = new Set(graph.relationships.flatMap((r) => [r.source, r.target]));
    const topics = graph.concepts.filter((c) => !shown || shown.has(c.id)).map((c) => ({ ...c, linked: c.isMaster || connected.has(c.id) }));
    const places = new Map(topics.map((t) => [t.id, t]));
    const lines = [
      ...topics.filter((t) => t.isMaster).map((t) => ({ id: `brain-${t.id}`, ends: [t.id], from: brainSurface(t), to: placeOf(t) })),
      ...graph.relationships.flatMap((r) => {
        const from = places.get(r.source);
        const to = places.get(r.target);
        return from && to && from !== to ? [{ id: r.id, ends: [r.source, r.target], from: placeOf(from), to: placeOf(to) }] : [];
      }),
    ];
    return { topics, lines };
  }, [graph, main, selectedId]);

  // Everything in view with the brain in the middle, without shrinking it until it can't be read.
  // A chosen topic comes to the front and moves to the middle instead.
  const chosen = useMemo(() => {
    const topic = selection && topics.find((t) => t.id === selection.id);
    return topic ? { topic, angle: facing(topic) } : null;
  }, [selection, topics]);
  useEffect(() => {
    if (!view.width || !view.height) return;
    const all = Math.min(1.1, Math.max(0.65, Math.min(view.width / (reach.across * 2 + EDGE), (view.height - space) / (reach.up * 2 + EDGE))));
    const height = view.height - Math.max(space, chosen ? covered : 0); // what is left in view
    const next = chosen ? Math.max(0.9, all) : all;
    const down = chosen ? project(chosen.topic, { turn: chosen.angle, tilt: REST_TILT }).y : 0;
    zoom.value = withSpring(next, iosSpring);
    x.value = withSpring(view.width / 2 - (size / 2) * next, iosSpring);
    y.value = withSpring(height / 2 - (size / 2 + down) * next, iosSpring);
  }, [view, reach, size, chosen, covered, space, x, y, zoom]);

  const planets = useMemo(() => orbit.slice(0, MOST_PLANETS).map((person, i, all) => ({ person, at: pathOf(i, all.length) })), [orbit]);

  // Which lines and topics are behind the brain: "1" for each one that is.
  const [behind, setBehind] = useState("");
  useAnimatedReaction(
    () => [...lines.map((l) => lineBetween(l.from, l.to, pose.value).depth), ...topics.map((t) => project(t, pose.value).depth), ...planets.map((p) => project(p.at, pose.value).depth)].map((depth) => (depth < 0 ? "1" : "0")).join(""),
    (now, before) => {
      if (now !== before) scheduleOnRN(setBehind, now);
    },
  );
  const layer = (back: boolean) => (
    <>
      {lines.map((line, i) => (behind[i] === "1") === back && <MapLine key={line.id} from={line.from} to={line.to} active={selectedId !== null && line.ends.includes(selectedId)} middle={size / 2} reach={reach.across} pose={pose} />)}
      {topics.map((topic, i) => (behind[lines.length + i] === "1") === back && <MapTopic key={topic.id} topic={topic} active={topic.id === selectedId} middle={size / 2} reach={reach.across} pose={pose} onSelect={onSelect} />)}
      {planets.map(({ person, at }, i) => (behind[lines.length + topics.length + i] === "1") === back && <MapPlanet key={person.handle} person={person} at={at} middle={size / 2} pose={pose} onVisit={onVisit} />)}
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
            <Brain width={graph.brain.width} height={graph.brain.height} tint={graph.brain.color} onTap={onBrainTap} pose={pose} facing={chosen} landed={landed} />
          </View>
          <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: 3 }]}>{layer(false)}</View>
        </Animated.View>
        {onLand && view.height > 0 && <NewDot width={view.width} from={view.height - space / 2} to={(view.height - space) / 2} onLand={onLand} />}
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
  const { title, isMaster, linked, exploreLater, width, height } = topic;
  const personal = !exploreLater && topic.status === "personal";
  const tone = active ? "onFill" : exploreLater ? "soft" : personal ? "personal" : linked ? "ink" : "muted";
  const place = placeOf(topic);
  const at = useDerivedValue(() => project(exploreLater ? adrift(place, pose.value) : place, pose.value));
  const spot = useAnimatedStyle(() => ({ transform: [{ translateX: at.value.x }, { translateY: at.value.y }, { scale: at.value.scale }] }));
  const layer = useAnimatedStyle(() => ({ zIndex: active ? 99 : topicLayer(at.value.depth, reach) })); // on its own, as it seldom changes
  const faded = useAnimatedStyle(() => ({ opacity: active ? 1 : clarity(at.value.depth, reach) }));
  return (
    <Animated.View style={[styles.spot, { left: middle - width / 2, top: middle - height / 2, width, height }, spot, layer]}>
      <Pressable accessibilityRole="button" accessibilityLabel={exploreLater ? `${title}, Rabbit Hole` : personal ? `${title}, Personal view` : title} accessibilityState={{ selected: active }} onPress={() => {
        tap();
        onSelect(topic.id);
      }} style={{ flex: 1 }}>
        <Animated.View style={[styles.topic, exploreLater ? styles.hole : !linked && styles.loose, personal && styles.personal, active && styles.active, faded]}>
          {exploreLater && <Rabbit color={active ? color.onFill : color.accent} size={15} />}
          {personal && <Feather color={color[tone]} size={14} />}
          <Txt bold={active || isMaster} size={14} tone={tone} numberOfLines={1} allowFontScaling={false} style={{ flexShrink: 1 }}>
            {title}
          </Txt>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
});

const PLANET = 38;

/** A brain someone follows. It glows when there is something new in it. */
const MapPlanet = memo(function MapPlanet({ person, at, middle, pose, onVisit }: { person: Planet; at: Place; middle: number; pose: SharedValue<Pose>; onVisit?: (handle: string) => void }) {
  const color = useColor();
  const now = useDerivedValue(() => project(at, pose.value));
  const spot = useAnimatedStyle(() => ({ opacity: clarity(now.value.depth, ORBIT), transform: [{ translateX: now.value.x }, { translateY: now.value.y }, { scale: now.value.scale }] }));
  const layer = useAnimatedStyle(() => ({ zIndex: topicLayer(now.value.depth, ORBIT) }));
  const fresh = person.fresh > 0;
  return (
    <Animated.View style={[{ position: "absolute", left: middle - PLANET / 2, top: middle - PLANET / 2, width: PLANET, height: PLANET, borderRadius: PLANET / 2, backgroundColor: color.bg }, fresh && { boxShadow: `0 0 18px 4px ${color.accent}b0` }, spot, layer]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${person.name}’s brain, in your orbit${fresh ? `, ${person.fresh} new` : ""}`} hitSlop={6} onPress={() => {
        tap();
        onVisit?.(person.handle);
      }}>
        <Avatar person={person} size={PLANET} />
      </Pressable>
    </Animated.View>
  );
});

const useStyles = makeStyles((color) =>
  StyleSheet.create({
    spot: { position: "absolute", borderRadius: 22, backgroundColor: color.bg }, // hides what is behind a faded topic
    topic: { flex: 1, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", borderRadius: 22, paddingHorizontal: 10, backgroundColor: color.tint },
    loose: { backgroundColor: "transparent", borderWidth: 1, borderStyle: "dashed", borderColor: color.line },
    hole: { backgroundColor: color.raised },
    personal: { backgroundColor: color.personalTint, borderWidth: 0 },
    active: { backgroundColor: color.fill, borderWidth: 0 },
  }),
);
