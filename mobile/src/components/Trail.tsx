import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import type { Discovery } from "@/lib/api";
import { useOpenTopic } from "@/lib/open-topic";
import { useColor } from "@/lib/theme";
import { TypeBadge } from "./Badges";
import { Button, Txt } from "./ui";

const ROW = 52;
const STEP = 28; // how much further in each find starts than what it was found from
const FIRST = 6; // the rest open on request
const DEEPEST = 5; // very deep trails stop moving in, so the names keep their room

type Stop = { topic: Discovery; x: number; y: number; from: { x: number; y: number } };

/** A path sways a little on its way down. */
const sway = (from: { x: number; y: number }, y: number) => from.x + 4 * Math.sin((y - from.y) / 24);

/** What a Master topic led to, as a glowing path that branches where one find led to more. It starts at `start`, under the topic's picture. */
export function Trail({ discoveries, start, width }: { discoveries: Discovery[]; start: number; width: number }) {
  const color = useColor();
  const openTopic = useOpenTopic();
  const [all, setAll] = useState(false);
  const { stops, count } = useMemo(() => {
    const stops: Stop[] = [];
    const walk = (topics: Discovery[], from: Stop["from"], depth: number) => {
      for (const topic of topics) {
        const stop = { topic, from, x: start + Math.min(depth, DEEPEST) * STEP, y: stops.length * ROW + ROW / 2 + 6 };
        stops.push(stop);
        walk(topic.discoveries, stop, depth + 1);
      }
    };
    walk(discoveries, { x: start, y: 0 }, 1);
    return { stops, count: stops.length };
  }, [discoveries, start]);
  const shown = all || count <= FIRST + 1 ? stops : stops.slice(0, FIRST);
  const height = shown.length * ROW + 10;

  // Each topic's path goes down to its last find, and a branch leaves it for every one.
  const path = useMemo(() => {
    const ends = new Map<Stop["from"], number>();
    let d = "";
    for (const { from, x, y } of shown) {
      const leaves = y - 20;
      ends.set(from, leaves);
      d += `M${sway(from, leaves).toFixed(1)} ${leaves}Q${sway(from, leaves).toFixed(1)} ${y} ${x} ${y}`;
    }
    for (const [from, end] of ends) {
      d += `M${from.x} ${from.y}`;
      for (let y = from.y + 5; y < end; y += 5) d += `L${sway(from, y).toFixed(1)} ${y}`;
      d += `L${sway(from, end).toFixed(1)} ${end}`;
    }
    return d;
  }, [shown]);

  if (count === 0) return null;
  return (
    <View>
      <View style={{ height }}>
        <Svg width={width} height={height} style={{ position: "absolute" }} pointerEvents="none" accessible={false}>
          <Path d={path} fill="none" stroke={color.accent} strokeWidth={9} strokeLinecap="round" opacity={0.13} />
          <Path d={path} fill="none" stroke={color.accent} strokeWidth={2} strokeLinecap="round" opacity={0.75} />
          {shown.map(({ topic, x, y }) => {
            const dot = topic.status === "personal" ? color.personal : color.accent;
            return [
              <Circle key={`${topic.id}-glow`} cx={x} cy={y} r={topic.isMaster ? 15 : 12} fill={dot} opacity={0.2} />,
              <Circle key={topic.id} cx={x} cy={y} r={topic.isMaster ? 8 : 5.5} fill={topic.isMaster ? color.bg : dot} stroke={dot} strokeWidth={topic.isMaster ? 3 : 0} />,
            ];
          })}
        </Svg>
        {shown.map(({ topic, x, y }) => (
          <Pressable key={topic.id} accessibilityRole="button" accessibilityLabel={topic.isMaster ? `${topic.title}, Master topic` : topic.title} onPress={() => openTopic(topic)} style={({ pressed }) => ({ position: "absolute", left: x + 20, right: 0, top: y - ROW / 2, height: ROW, flexDirection: "row", alignItems: "center", gap: 8, opacity: pressed ? 0.55 : 1 })}>
            <Txt size={16} bold={topic.isMaster} numberOfLines={2} style={{ flexShrink: 1, lineHeight: 20 }}>{topic.title}</Txt>
            <TypeBadge status={topic.status} />
          </Pressable>
        ))}
      </View>
      {shown.length < count && <Button look="quiet" title={`Follow ${count - shown.length} more`} onPress={() => setAll(true)} style={{ alignSelf: "flex-start", marginLeft: start + STEP + 20 }} />}
    </View>
  );
}
