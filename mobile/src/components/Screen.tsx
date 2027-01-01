import { useRouter } from "expo-router";
import { ChevronLeft, X } from "lucide-react-native";
import type { ReactNode, Ref } from "react";
import Animated, { interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { type GestureResponderEvent, KeyboardAvoidingView, Pressable, ScrollView, type ScrollViewInstance, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HERO } from "@/lib/open-topic";
import { useColor } from "@/lib/theme";
import { tap } from "@/lib/touch";
import { Fade } from "./Dots";
import { Title } from "./ui";

export function IconButton({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) {
  const color = useColor();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => {
      tap();
      onPress();
    }} style={({ pressed }) => ({ width: 48, height: 48, alignItems: "center", justifyContent: "center", borderRadius: 24, backgroundColor: pressed ? color.chip : "transparent" })}>
      {children}
    </Pressable>
  );
}

/** Closes the keyboard after a touch anywhere but on the field being typed in. What was touched still does its job first, and may move on to another field. */
function closeKeyboard({ target }: GestureResponderEvent) {
  const field = TextInput.State.currentlyFocusedInput();
  if (!field || (target as unknown) === field) return;
  setTimeout(() => {
    if (TextInput.State.currentlyFocusedInput() === field) field.blur();
  }, 50);
}

/** A screen opened over the tabs: a header with a way back, and a scrolling form. `action` goes at the end of the header. A `sheet` slides up and is pulled down to close. */
export function StackScreen({ title, sheet, action, children, ref }: { title: string; sheet?: boolean; action?: ReactNode; children: ReactNode; ref?: Ref<ScrollViewInstance> }) {
  const color = useColor();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const leave = () => (router.canGoBack() ? router.back() : router.replace("/concepts"));
  return (
    <KeyboardAvoidingView behavior="padding" onTouchEnd={closeKeyboard} style={{ flex: 1, backgroundColor: sheet ? color.panel : color.bg, paddingTop: sheet ? 0 : insets.top }}>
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
      <ScrollView ref={ref} nestedScrollEnabled={sheet} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ gap: 20, padding: 20, paddingTop: 8, paddingBottom: insets.bottom + 32 }}>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** A topic's page: a picture at the top with `heading` on it, which moves away more slowly than the page. Its name joins the bar once it has scrolled past. */
export function HeroScreen({ title, picture, heading, action, children }: { title: string; picture: ReactNode; heading: ReactNode; action?: ReactNode; children: ReactNode }) {
  const color = useColor();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const scrolled = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrolled.value = event.contentOffset.y;
  });
  const slower = useAnimatedStyle(() => ({ transform: [{ translateY: scrolled.value * 0.45 }] }));
  const bar = useAnimatedStyle(() => ({ opacity: interpolate(scrolled.value, [HERO - 150, HERO - 90], [0, 1], "clamp") }));
  const leave = () => (router.canGoBack() ? router.back() : router.replace("/concepts"));
  return (
    <KeyboardAvoidingView behavior="padding" onTouchEnd={closeKeyboard} style={{ flex: 1, backgroundColor: color.bg }}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <View style={{ minHeight: HERO, justifyContent: "flex-end", overflow: "hidden", paddingTop: insets.top + 90 }}>
          <Animated.View style={[{ position: "absolute", top: 0, left: 0, right: 0, height: HERO }, slower]}>
            {picture}
            <Fade into={color.bg} from={20} />
          </Animated.View>
          <View style={{ gap: 8, paddingHorizontal: 20, paddingBottom: 8 }}>{heading}</View>
        </View>
        <View style={{ gap: 26, paddingHorizontal: 20, paddingTop: 12 }}>{children}</View>
      </Animated.ScrollView>
      <View pointerEvents="box-none" style={{ position: "absolute", top: 0, left: 0, right: 0, flexDirection: "row", alignItems: "center", gap: 4, paddingTop: insets.top + 4, paddingBottom: 6, paddingHorizontal: 10 }}>
        <Animated.View pointerEvents="none" style={[{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: color.bg }, bar]} />
        <View style={{ borderRadius: 24, backgroundColor: `${color.bg}a6` }}>
          <IconButton label="Back" onPress={leave}>
            <ChevronLeft color={color.accent} size={28} />
          </IconButton>
        </View>
        <Animated.View pointerEvents="none" style={[{ flex: 1, paddingLeft: 4 }, bar]}>
          <Title size={24} accessibilityRole="text" numberOfLines={1}>{title}</Title>
        </Animated.View>
        {action}
      </View>
    </KeyboardAvoidingView>
  );
}

/** Keeps what scrolls under the phone's clock from mixing with it. */
export function ClockShade() {
  const color = useColor();
  const insets = useSafeAreaInsets();
  return <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, height: insets.top + 10, experimental_backgroundImage: `linear-gradient(to bottom, ${color.bg} 65%, ${color.bg}00)` }} />;
}
