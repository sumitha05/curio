import { useRouter } from "expo-router";
import { ArrowLeft, X } from "lucide-react-native";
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

/** A screen opened over the tabs: a header with a way back, and a scrolling form. */
export function StackScreen({ title, close, children, ref }: { title: string; close?: boolean; children: ReactNode; ref?: Ref<ScrollViewInstance> }) {
  const color = useColor();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const Icon = close ? X : ArrowLeft;
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 8, paddingVertical: 4, gap: 4 }}>
        <IconButton label={close ? "Close" : "Back"} onPress={() => (router.canGoBack() ? router.back() : router.replace("/concepts"))}>
          <Icon color={color.accent} size={24} />
        </IconButton>
        <Title size={26}>{title}</Title>
      </View>
      <ScrollView ref={ref} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 20, padding: 20, paddingTop: 8, paddingBottom: insets.bottom + 32 }}>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
