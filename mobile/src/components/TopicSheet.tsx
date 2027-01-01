import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { X } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { GestureDetector, useNativeGesture, usePanGesture } from "react-native-gesture-handler";
import Animated, { FadeIn, scrollTo, useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { api, type Graph, type GraphNode, imageSource, messageFor } from "@/lib/api";
import { iosSpring } from "@/lib/motion";
import { useOffline } from "@/lib/offline";
import { useRevision } from "@/lib/revision";
import { useTabBarSpace } from "@/lib/tab-bar";
import { makeStyles, useColor } from "@/lib/theme";
import { done } from "@/lib/touch";
import { Badges } from "@/components/Badges";
import { ImageViewer } from "./Photos";
import { IconButton } from "./Screen";
import { Button, Heading, Notice, Title, Txt } from "./ui";

const HANDLE = 22;

type Props = { graph: Graph; selected: GraphNode | undefined; onGo: (id: string) => void; onStarted: () => Promise<unknown>; onClose: () => void; onHeight: (height: number) => void; visiting?: boolean };

/**
 * The chosen topic, in a sheet over the map that moves like the ones on iOS: on a spring, and with the finger.
 * While `visiting` someone else's brain, it opens their topic as they share it.
 * It always has its full height and is moved down until only its content shows, so nothing is laid out again while it moves.
 */
export function TopicSheet({ graph, selected, onGo, onStarted, onClose, onHeight, visiting = false }: Props) {
  const styles = useStyles();
  const full = Math.round(useWindowDimensions().height * 0.66);
  const [shown, setShown] = useState<{ topic: GraphNode; swapped: boolean } | null>(null); // stays while the sheet slides away
  if (selected && selected !== shown?.topic) setShown({ topic: selected, swapped: shown !== null });

  const offset = useSharedValue(full);
  const rest = useSharedValue(full); // where it stops when open; `full` until its content is measured
  const scrolled = useSharedValue(0);
  const scroller = useAnimatedRef<ScrollView>();
  const isOpen = selected !== undefined;

  useEffect(() => {
    if (isOpen) {
      if (rest.value < full) offset.value = withSpring(rest.value, iosSpring);
      return;
    }
    offset.value = withSpring(full, iosSpring, (finished) => {
      if (!finished) return;
      rest.value = full;
      scheduleOnRN(setShown, null);
    });
  }, [isOpen, full, offset, rest]);

  function measured(height: number) {
    if (!isOpen) return;
    const visible = Math.min(full, HANDLE + height);
    rest.value = full - visible;
    offset.value = withSpring(full - visible, iosSpring);
    onHeight(visible);
  }

  const scroll = useNativeGesture({});
  const drag = usePanGesture({
    simultaneousWith: scroll,
    activeOffsetY: [-8, 8],
    failOffsetX: [-14, 14],
    onUpdate: (event) => {
      "worklet";
      // The content scrolls first. From its top, the sheet itself follows the finger.
      if (offset.value <= rest.value && (scrolled.value > 0 || event.changeY <= 0)) return;
      offset.value = Math.max(rest.value, offset.value + event.changeY);
      scrollTo(scroller, 0, 0, false);
    },
    onDeactivate: (event) => {
      "worklet";
      if (offset.value <= rest.value) return;
      const heading = offset.value - rest.value + event.velocityY * 0.2; // where a flick would carry it
      const closes = heading > (full - rest.value) * 0.45;
      offset.value = withSpring(closes ? full : rest.value, { ...iosSpring, velocity: event.velocityY });
      if (closes) scheduleOnRN(onClose);
    },
  });
  const onScroll = useAnimatedScrollHandler((event) => {
    scrolled.value = event.contentOffset.y;
  });
  const moved = useAnimatedStyle(() => ({ transform: [{ translateY: offset.value }] }));

  if (!shown) return null;
  return (
    <GestureDetector gesture={drag}>
      <Animated.View style={[styles.sheet, { height: full }, moved]}>
        <View style={{ height: HANDLE, alignItems: "center", justifyContent: "center" }}>
          <View style={styles.handle} />
        </View>
        <GestureDetector gesture={scroll}>
          <Animated.ScrollView
            key={shown.topic.id}
            ref={scroller}
            keyboardShouldPersistTaps="handled"
            overScrollMode="never"
            bounces={false}
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={onScroll}
            onLayout={() => {
              scrolled.value = 0;
            }}
            onContentSizeChange={(_, height) => measured(height)}
          >
            <Animated.View entering={shown.swapped ? FadeIn.duration(220) : undefined}>
              <Topic graph={graph} topic={shown.topic} onGo={onGo} onStarted={onStarted} onClose={onClose} visiting={visiting} />
            </Animated.View>
          </Animated.ScrollView>
        </GestureDetector>
      </Animated.View>
    </GestureDetector>
  );
}

function Topic({ graph, topic, onGo, onStarted, onClose, visiting }: { visiting: boolean; graph: Graph; topic: GraphNode; onGo: (id: string) => void; onStarted: () => Promise<unknown>; onClose: () => void }) {
  const color = useColor();
  const styles = useStyles();
  const router = useRouter();
  const tabBarSpace = useTabBarSpace();
  const { offline, waiting } = useOffline();
  const labelSpace = offline || waiting > 0 ? 36 : 0; // what says so is above the tab bar
  const [open, setOpen] = useState<string | null>(null);
  const titles = new Map(graph.concepts.map((c) => [c.id, c.title]));
  const connections = graph.relationships.filter((r) => r.source === topic.id || r.target === topic.id);
  const images = topic.images.map((id, index) => (
    <Pressable key={id} accessibilityRole="imagebutton" accessibilityLabel={`Open image ${index + 1}`} onPress={() => setOpen(id)}>
      <Image source={imageSource(id)} style={topic.images.length === 1 ? styles.picture : styles.pictures} contentFit="cover" transition={150} />
    </Pressable>
  ));
  return (
    <View style={{ gap: 14, paddingBottom: tabBarSpace + 4 + labelSpace }}>
      <View style={{ flexDirection: "row", alignItems: "flex-start", paddingLeft: 20, paddingRight: 8 }}>
        <View style={{ flex: 1, gap: 4, paddingTop: 6 }}>
          <Title size={28}>{topic.title}</Title>
          <Txt tone="soft">{topic.shortDescription || "No description yet"}</Txt>
          <Badges status={topic.status} tags={topic.tags} />
        </View>
        <IconButton label="Close" onPress={onClose}>
          <X color={color.accent} size={24} />
        </IconButton>
      </View>
      {images.length === 1 && <View style={{ paddingHorizontal: 20 }}>{images}</View>}
      {images.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingHorizontal: 20 }}>
          {images}
        </ScrollView>
      )}
      <View style={{ gap: 12, paddingHorizontal: 20 }}>
        {topic.exploreLater && <StartExploring id={topic.id} onStarted={onStarted} />}
        <Button look="tinted" title={visiting ? "Open topic" : "Open full note"} onPress={() => router.push(visiting ? `/shared/${topic.id}` : `/concept/${topic.id}`)} />
        {!topic.exploreLater && <Heading>Connections</Heading>}
        {!topic.exploreLater && connections.length === 0 && <Txt tone="muted">{topic.isMaster ? "No curios yet." : "Not connected yet."}</Txt>}
        {connections.map((r) => {
          const outgoing = r.source === topic.id;
          const otherId = outgoing ? r.target : r.source;
          return (
            <Pressable key={r.id} accessibilityRole="button" onPress={() => onGo(otherId)} style={({ pressed }) => ({ gap: 1, borderLeftWidth: 2, borderLeftColor: color.accent, paddingLeft: 14, paddingVertical: 4, opacity: pressed ? 0.6 : 1 })}>
              <Txt size={13} tone="muted">{outgoing ? `${r.type} →` : `← ${r.type}`}</Txt>
              <Txt>{titles.get(otherId)}</Txt>
              {r.explanation !== "" && <Txt size={13} tone="muted">{r.explanation}</Txt>}
            </Pressable>
          );
        })}
      </View>
      <ImageViewer source={open ? imageSource(open) : null} onClose={() => setOpen(null)} />
    </View>
  );
}

/** Turns a Rabbit Hole into a Master topic, which joins it to the brain. */
function StartExploring({ id, onStarted }: { id: string; onStarted: () => Promise<unknown> }) {
  const { refresh } = useRevision();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  async function start() {
    setBusy(true);
    setProblem(null);
    try {
      await api(`/concepts/${id}/start`, "POST", {});
      done();
      await Promise.all([onStarted(), refresh()]);
    } catch (error) {
      setProblem(messageFor(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Txt tone="muted">One of your Rabbit Holes. Starting it makes it a Master topic.</Txt>
      {problem && <Notice alert>{problem}</Notice>}
      <Button look="primary" title="Start exploring" busy={busy} onPress={start} />
    </>
  );
}

const useStyles = makeStyles((color) =>
  StyleSheet.create({
    sheet: { position: "absolute", left: 0, right: 0, bottom: 0, zIndex: 2, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: color.panel, boxShadow: "0 -6px 24px rgba(0, 0, 0, 0.16)" },
    handle: { width: 44, height: 5, borderRadius: 3, backgroundColor: color.line },
    picture: { width: "100%", height: 190, borderRadius: 16, backgroundColor: color.raised },
    pictures: { width: 210, height: 150, borderRadius: 16, backgroundColor: color.raised },
  }),
);
