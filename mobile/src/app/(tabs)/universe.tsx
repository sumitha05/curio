import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures } from "react-native-gesture-handler";
import Animated, { SlideInDown, SlideOutDown, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Line } from "react-native-svg";
import { MatchList } from "@/components/ConceptPicker";
import { Button, Empty, Eyebrow, Field, Loading, Notice, Title, Txt } from "@/components/ui";
import { type Graph, type GraphNode, messageFor, useApi } from "@/lib/api";
import { iosEasing } from "@/lib/motion";
import { useTabBarSpace } from "@/lib/tab-bar";
import { makeStyles, useColor } from "@/lib/theme";

const MIN_ZOOM = 0.2;
const MAX_ZOOM = 2.5;
const EDGE = 40; // room around the outermost concepts

export default function Universe() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { data, error, reload } = useApi<Graph>("/universe");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [focus, setFocus] = useState<{ id: string } | null>(null);
  const q = query.trim().toLowerCase();
  const matches = q ? (data?.concepts ?? []).filter((c) => c.title.toLowerCase().includes(q)).slice(0, 6) : [];
  const selected = data?.concepts.find((c) => c.id === selectedId);

  function goTo(id: string) {
    setSelectedId(id);
    setFocus({ id });
    setQuery("");
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={{ zIndex: 1, gap: 10, paddingHorizontal: 20, paddingTop: insets.top + 12, paddingBottom: 10 }}>
        <Title>Universe</Title>
        {data && data.concepts.length > 0 && (
          <View>
            <Field accessibilityLabel="Find a concept" placeholder="Find a concept" value={query} onChangeText={setQuery} autoCorrect={false} />
            {matches.length > 0 && (
              <View style={styles.matches}>
                <MatchList matches={matches.map((m) => ({ ...m, shortDescription: "", isMaster: false }))} onPick={(match) => goTo(match.id)} />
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
          <Empty>Your universe is empty. Tap + to capture the first thing you find, and it appears here.</Empty>
        </View>
      )}
      {data && data.concepts.length > 0 && <GraphCanvas graph={data} selectedId={selectedId} focus={focus} onSelect={setSelectedId} />}
      {data && selected && <Details graph={data} selected={selected} onGo={goTo} onClose={() => setSelectedId(null)} />}
    </View>
  );
}

function GraphCanvas({ graph, selectedId, focus, onSelect }: { graph: Graph; selectedId: string | null; focus: { id: string } | null; onSelect: (id: string | null) => void }) {
  const color = useColor();
  const styles = useStyles();
  const [view, setView] = useState({ width: 0, height: 0 });
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const tabBarSpace = useTabBarSpace();
  const zoom = useSharedValue(1);

  const { nodes, width, height } = useMemo(() => {
    const left = Math.min(...graph.concepts.map((c) => c.x)) - EDGE;
    const top = Math.min(...graph.concepts.map((c) => c.y)) - EDGE;
    return {
      nodes: new Map(graph.concepts.map((c) => [c.id, { ...c, x: c.x - left, y: c.y - top }])),
      width: Math.max(...graph.concepts.map((c) => c.x + c.width)) - left + EDGE,
      height: Math.max(...graph.concepts.map((c) => c.y + c.height)) - top + EDGE,
    };
  }, [graph]);
  const connected = useMemo(() => new Set(graph.relationships.flatMap((r) => [r.source, r.target])), [graph]);

  // Fit everything in view when the graph's size changes, without shrinking it until it can't be read.
  useEffect(() => {
    if (!view.width || !view.height) return;
    const fit = Math.min(1.1, Math.max(0.5, Math.min(view.width / width, view.height / height)));
    zoom.value = withTiming(fit);
    x.value = withTiming((view.width - width * fit) / 2);
    y.value = withTiming((view.height - height * fit) / 2);
  }, [view, width, height, x, y, zoom]);

  // Centre on a concept chosen from search or the details panel.
  useEffect(() => {
    const node = focus && nodes.get(focus.id);
    if (!node || !view.width) return;
    zoom.value = withTiming(1);
    x.value = withTiming(view.width / 2 - (node.x + node.width / 2));
    y.value = withTiming(view.height / 2 - (node.y + node.height / 2));
  }, [focus, nodes, view, x, y, zoom]);

  const pan = usePanGesture({
    minDistance: 6,
    onUpdate: (event) => {
      "worklet";
      x.value += event.changeX;
      y.value += event.changeY;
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
        // The bar covers the bottom of the graph, unless the details panel is already above it.
        onLayout={({ nativeEvent: { layout } }) => setView({ width: layout.width, height: layout.height - (selectedId ? 0 : tabBarSpace) })}
      >
        <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={() => onSelect(null)} />
        <Animated.View pointerEvents="box-none" style={[{ position: "absolute", width, height, transformOrigin: "0 0" }, moved]}>
          <Svg width={width} height={height} pointerEvents="none" style={StyleSheet.absoluteFill}>
            {graph.relationships.map((r) => {
              const a = nodes.get(r.source);
              const b = nodes.get(r.target);
              if (!a || !b) return null;
              const active = r.source === selectedId || r.target === selectedId;
              return (
                <Line
                  key={r.id}
                  x1={a.x + a.width / 2}
                  y1={a.y + a.height / 2}
                  x2={b.x + b.width / 2}
                  y2={b.y + b.height / 2}
                  stroke={active ? color.accent : color.line}
                  strokeWidth={active ? 2 : 1.5}
                />
              );
            })}
          </Svg>
          {[...nodes.values()].map((node) => {
            const active = node.id === selectedId;
            const linked = connected.has(node.id);
            return (
              <Pressable
                key={node.id}
                accessibilityRole="button"
                accessibilityLabel={node.title}
                accessibilityState={{ selected: active }}
                onPress={() => onSelect(node.id)}
                style={[styles.node, { left: node.x, top: node.y, width: node.width, height: node.height }, !linked && styles.loose, active && styles.active]}
              >
                <Txt bold={active} size={14} tone={active ? "onFill" : linked ? "ink" : "muted"} numberOfLines={1} allowFontScaling={false}>
                  {node.title}
                </Txt>
              </Pressable>
            );
          })}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

function Details({ graph, selected, onGo, onClose }: { graph: Graph; selected: GraphNode; onGo: (id: string) => void; onClose: () => void }) {
  const color = useColor();
  const styles = useStyles();
  const router = useRouter();
  const tabBarSpace = useTabBarSpace();
  const titles = new Map(graph.concepts.map((c) => [c.id, c.title]));
  const connections = graph.relationships.filter((r) => r.source === selected.id || r.target === selected.id);
  return (
    <Animated.View entering={SlideInDown.duration(450).easing(iosEasing)} exiting={SlideOutDown.duration(320).easing(iosEasing)} style={styles.details}>
      <ScrollView contentContainerStyle={{ gap: 12, padding: 20 }}>
        <Title size={28}>{selected.title}</Title>
        <Txt tone="soft">{selected.shortDescription || "Quick capture · no description yet"}</Txt>
        <Eyebrow>Connections</Eyebrow>
        {connections.length === 0 && <Txt tone="muted">Not connected yet.</Txt>}
        {connections.map((r) => {
          const outgoing = r.source === selected.id;
          const otherId = outgoing ? r.target : r.source;
          return (
            <Pressable key={r.id} accessibilityRole="button" onPress={() => onGo(otherId)} style={{ gap: 2, borderRadius: 10, backgroundColor: color.raised, padding: 12 }}>
              <Txt size={12} tone="muted">{outgoing ? `${r.type} →` : `← ${r.type}`}</Txt>
              <Txt>{titles.get(otherId)}</Txt>
              {r.explanation !== "" && <Txt size={13} tone="muted">{r.explanation}</Txt>}
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={{ flexDirection: "row", gap: 8, paddingHorizontal: 20, paddingBottom: tabBarSpace }}>
        <Button style={{ flex: 1 }} title="Close" onPress={onClose} />
        <Button look="tinted" style={{ flex: 1 }} title="Open full note" onPress={() => router.push(`/concept/${selected.id}`)} />
      </View>
    </Animated.View>
  );
}

const useStyles = makeStyles((color) =>
  StyleSheet.create({
    matches: { position: "absolute", top: "100%", left: 0, right: 0, marginTop: 4 },
    node: { position: "absolute", alignItems: "center", justifyContent: "center", borderRadius: 22, paddingHorizontal: 10, backgroundColor: color.tint },
    loose: { backgroundColor: color.bg, borderWidth: 1, borderStyle: "dashed", borderColor: color.line },
    active: { backgroundColor: color.fill, borderWidth: 0 },
    details: { maxHeight: "58%", borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: color.panel },
  }),
);
