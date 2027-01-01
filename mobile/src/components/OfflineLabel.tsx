import { CloudOff, CloudUpload } from "lucide-react-native";
import { View } from "react-native";
import Animated, { FadeInDown, FadeOutDown } from "react-native-reanimated";
import { useOffline } from "@/lib/offline";
import { useTabBarSpace } from "@/lib/tab-bar";
import { useColor } from "@/lib/theme";
import { Txt } from "./ui";

/** Says above the tab bar that there is no internet, or that changes still have to be sent. */
export function OfflineLabel() {
  const color = useColor();
  const space = useTabBarSpace();
  const { offline, waiting } = useOffline();
  if (!offline && waiting === 0) return null;
  const Icon = offline ? CloudOff : CloudUpload;
  const words = !offline ? "Sending your changes…" : waiting > 0 ? "Offline. Your changes are sent later" : "Offline. Showing what’s on your phone";
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, bottom: space - 6, alignItems: "center" }}>
      <Animated.View entering={FadeInDown.duration(260)} exiting={FadeOutDown.duration(200)} accessibilityLiveRegion="polite" style={{ flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: color.bar, boxShadow: "0 4px 16px rgba(0, 0, 0, 0.2)" }}>
        <Icon color={color.accent} size={16} />
        <Txt size={13} tone="soft">{words}</Txt>
      </Animated.View>
    </View>
  );
}
