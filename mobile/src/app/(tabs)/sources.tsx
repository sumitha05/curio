import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Empty, Title } from "@/components/ui";

export default function Sources() {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ gap: 16, padding: 20, paddingTop: insets.top + 16 }}>
      <Title>Sources</Title>
      <Empty>The source library is coming later. Links you add in Quick Capture are already saved and shown on each concept.</Empty>
    </View>
  );
}
