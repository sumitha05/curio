import { X } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { isYear, monthName, plural, type RecapInfo } from "@/lib/recap";
import { useColor } from "@/lib/theme";
import { tap } from "@/lib/touch";
import { DotArt } from "./Dots";
import { IconButton } from "./Screen";
import { Title, Txt } from "./ui";

/** Says that a recap is ready. */
export function RecapBanner({ news, onOpen, onDismiss }: { news: RecapInfo; onOpen: () => void; onDismiss: () => void }) {
  const color = useColor();
  const title = `Your ${isYear(news.period) ? news.period : monthName(news.period)} recap is here`;
  const made = [news.topics > 0 && plural(news.topics, "new topic"), news.notes > 0 && plural(news.notes, "note")].filter(Boolean).join(", ");
  return (
    <View style={{ flexDirection: "row", alignItems: "center", overflow: "hidden", borderRadius: 20, backgroundColor: color.fill }}>
      <View pointerEvents="none" style={{ position: "absolute", right: 0, top: 0, opacity: 0.28 }}>
        <DotArt words={news.period} form={isYear(news.period) ? "burst" : "ripple"} width={190} height={72} gap={8} color={color.onFill} />
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={() => {
        tap();
        onOpen();
      }} style={({ pressed }) => ({ flex: 1, minHeight: 68, justifyContent: "center", paddingLeft: 18, paddingVertical: 10, opacity: pressed ? 0.7 : 1 })}>
        <Title size={23} accessibilityRole="text" style={{ color: color.onFill }}>{title}</Title>
        <Txt size={13} tone="onFillSoft">{made || "See what you connected"}</Txt>
      </Pressable>
      <IconButton label="Hide this recap" onPress={onDismiss}>
        <X color={color.onFill} size={20} />
      </IconButton>
    </View>
  );
}
