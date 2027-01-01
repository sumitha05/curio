import { Brain } from "lucide-react-native";
import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import type { ConceptCard as Concept } from "@/lib/api";
import { useOpenTopic } from "@/lib/open-topic";
import { useColor } from "@/lib/theme";
import { TYPES } from "@/lib/types";
import { TYPE_ICONS, useCardColor } from "./Badges";
import { Cover, Fade } from "./Dots";
import { Title, Txt } from "./ui";

const TALL = [232, 268, 204]; // pictures differ in height, so the two columns don't line up
const RADIUS = 22;

/** A topic in the grid: its picture with its name on it, or its dots with a few words below. */
export const ConceptCard = memo(function ConceptCard({ topic, width, shared }: { topic: Concept; width: number; shared?: boolean }) {
  const color = useColor();
  const cardColor = useCardColor();
  const openTopic = useOpenTopic(shared);
  const { title, shortDescription, image, isMaster, status } = topic;
  const type = TYPES.find(({ value }) => value === status);
  const Type = type && TYPE_ICONS[type.value];
  const height = TALL[[...topic.id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % TALL.length];
  const marks = (
    <View style={{ flexDirection: "row", gap: 6 }}>
      {isMaster && <Mark><Brain color={color.accent} size={15} /></Mark>}
      {type && Type && <Mark back={color[type.value]}><Type color={color[`${type.value}Tint`]} size={14} /></Mark>}
    </View>
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, isMaster && "Master topic", type?.label].filter(Boolean).join(", ")}
      onPress={() => openTopic(topic)}
      style={({ pressed }) => ({ overflow: "hidden", borderRadius: RADIUS, backgroundColor: cardColor(topic), transform: [{ scale: pressed ? 0.97 : 1 }] })}
    >
      {image ? (
        <>
          <Cover topic={topic} width={width} height={height} />
          <Fade into="#0d1017" from={35} least="d0" />
          <View style={[StyleSheet.absoluteFill, { justifyContent: "space-between", padding: 14 }]}>
            {marks}
            <Title size={25} accessibilityRole="text" numberOfLines={3} style={{ color: "#ffffff" }}>{title}</Title>
          </View>
        </>
      ) : (
        <>
          <Cover topic={topic} width={width} height={112} />
          <View style={{ position: "absolute", top: 14, left: 14 }}>{marks}</View>
          <View style={{ gap: 4, padding: 14 }}>
            <Title size={25} accessibilityRole="text" numberOfLines={3}>{title}</Title>
            {shortDescription !== "" && <Txt size={14} tone="soft" numberOfLines={4}>{shortDescription}</Txt>}
          </View>
        </>
      )}
    </Pressable>
  );
});

function Mark({ back, children }: { back?: string; children: React.ReactNode }) {
  const color = useColor();
  return <View style={{ width: 28, height: 28, alignItems: "center", justifyContent: "center", borderRadius: 14, backgroundColor: back ?? `${color.bg}d9` }}>{children}</View>;
}
