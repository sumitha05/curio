import { useRouter } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { View } from "react-native";
import { DotArt } from "@/components/Dots";
import { Row } from "@/components/People";
import { StackScreen } from "@/components/Screen";
import { Empty, Loading } from "@/components/ui";
import { useApi } from "@/lib/api";
import { isYear, periodName, plural, type RecapInfo, ZONE } from "@/lib/recap";
import { useColor } from "@/lib/theme";

/** Every month and year to look back on. */
export default function Recaps() {
  const color = useColor();
  const router = useRouter();
  const { data, error, reload } = useApi<RecapInfo[]>(`/recaps?zone=${ZONE}`);
  return (
    <StackScreen title="Recaps">
      {!data && <Loading error={error} retry={reload} />}
      {data?.length === 0 && <Empty>It hasn’t been long enough for a recap yet. You get one when a month is over and you added at least 5 topics or notes in it. It shows what you added, when, and what you went deepest into.</Empty>}
      <View style={{ gap: 12 }}>
        {data?.map(({ period, topics, notes }) => (
          <Row
            key={period}
            icon={
              <View style={{ width: 54, height: 54, overflow: "hidden", borderRadius: 16, backgroundColor: isYear(period) ? color.fill : color.tint }}>
                <DotArt words={period} form={isYear(period) ? "burst" : "ripple"} width={54} height={54} gap={7} color={isYear(period) ? color.onFill : color.accent} />
              </View>
            }
            title={periodName(period)}
            hint={`${plural(topics, "new topic")}, ${plural(notes, "note")}`}
            end={<ChevronRight color={color.muted} size={20} />}
            onPress={() => router.push(`/recap/${period}`)}
          />
        ))}
      </View>
    </StackScreen>
  );
}
