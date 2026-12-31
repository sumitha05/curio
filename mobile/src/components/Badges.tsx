import { BadgeCheck, Feather, FlaskConical, type LucideIcon } from "lucide-react-native";
import { View } from "react-native";
import type { ConceptStatus } from "@/lib/api";
import { useColor } from "@/lib/theme";
import { TYPES, type TypedStatus } from "@/lib/types";
import { Txt } from "./ui";

export const TYPE_ICONS: Record<TypedStatus, LucideIcon> = { verified: BadgeCheck, proposed: FlaskConical, personal: Feather };

/** A topic's type. Nothing when it has none. */
export function TypeBadge({ status }: { status: ConceptStatus }) {
  const color = useColor();
  const type = TYPES.find(({ value }) => value === status);
  if (!type) return null;
  const Icon = TYPE_ICONS[type.value];
  return (
    <View style={{ alignSelf: "center", flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3, backgroundColor: color[type.value] }}>
      <Icon color={color[`${type.value}Tint`]} size={12} />
      <Txt bold size={12} tone={`${type.value}Tint`}>{type.label}</Txt>
    </View>
  );
}

/** The colour of a topic's card: someone's own view stands apart from everything else. */
export function useCardColor() {
  const color = useColor();
  return (topic: { isMaster: boolean; status: ConceptStatus }) => (topic.status === "personal" ? color.personalTint : topic.isMaster ? color.tint : color.panel);
}

/** What a topic is and how it is tagged, in one line. */
export function Badges({ isMaster, status, tags }: { isMaster?: boolean; status: ConceptStatus; tags: string[] }) {
  if (!isMaster && status === "unverified" && tags.length === 0) return null;
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 8, rowGap: 6, paddingTop: 2 }}>
      {isMaster && <Txt bold size={12} tone="accent">Master topic</Txt>}
      <TypeBadge status={status} />
      {tags.map((tag) => (
        <Txt key={tag} size={12} tone="muted">#{tag}</Txt>
      ))}
    </View>
  );
}
