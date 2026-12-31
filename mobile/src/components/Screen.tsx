import { useRouter } from "expo-router";
import { ChevronLeft, X } from "lucide-react-native";
import type { ReactNode, Ref } from "react";
import { KeyboardAvoidingView, Pressable, ScrollView, type ScrollViewInstance, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColor } from "@/lib/theme";
import { Title } from "./ui";

export function IconButton({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) {
  const color = useColor();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ width: 48, height: 48, alignItems: "center", justifyContent: "center", borderRadius: 24, backgroundColor: pressed ? color.chip : "transparent" })}>
      {children}
    </Pressable>
  );
}

/** A screen opened over the tabs: a header with a way back, and a scrolling form. `action` goes at the end of the header. A `sheet` slides up and is pulled down to close. */
export function StackScreen({ title, sheet, action, children, ref }: { title: string; sheet?: boolean; action?: ReactNode; children: ReactNode; ref?: Ref<ScrollViewInstance> }) {
  const color = useColor();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const leave = () => (router.canGoBack() ? router.back() : router.replace("/concepts"));
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: sheet ? color.panel : color.bg, paddingTop: sheet ? 0 : insets.top }}>
      {sheet ? (
        <View style={{ paddingTop: 10, paddingLeft: 20, paddingRight: 8 }}>
          <View style={{ alignSelf: "center", width: 44, height: 5, borderRadius: 3, backgroundColor: color.line }} />
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Title size={28} style={{ flex: 1 }}>{title}</Title>
            <IconButton label="Close" onPress={leave}>
              <X color={color.accent} size={24} />
            </IconButton>
          </View>
        </View>
      ) : (
        <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 8, paddingVertical: 4, gap: 4 }}>
          <IconButton label="Back" onPress={leave}>
            <ChevronLeft color={color.accent} size={28} />
          </IconButton>
          <Title size={26} style={{ flex: 1 }}>{title}</Title>
          {action}
        </View>
      )}
      <ScrollView ref={ref} nestedScrollEnabled={sheet} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 20, padding: 20, paddingTop: 8, paddingBottom: insets.bottom + 32 }}>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
