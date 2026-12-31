import { useRouter } from "expo-router";
import { type BottomTabBarProps, type BottomTabNavigationOptions, Tabs } from "expo-router/js-tabs";
import { Brain, CircleUserRound, Compass, Lightbulb, Plus } from "lucide-react-native";
import { useEffect } from "react";
import { Easing, Pressable, useWindowDimensions, View, StyleSheet } from "react-native";
import Animated, { interpolate, type SharedValue, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Txt } from "@/components/ui";
import { GLIDE, IOS_CURVE } from "@/lib/motion";
import { useReminderTaps } from "@/lib/revision";
import { TAB_BAR_HEIGHT, tabBarBottom } from "@/lib/tab-bar";
import { makeStyles, useColor } from "@/lib/theme";

// `labelWidth` is the label's width at the size used in the bar. `iconSpace` is the extra blank space left of a
// narrow icon, which is taken off the active tab so every side looks the same.
const TABS = {
  universe: { label: "Brain", labelWidth: 34, iconSpace: 0, Icon: Brain },
  discoveries: { label: "Curios", labelWidth: 42, iconSpace: 0, Icon: Compass },
  concepts: { label: "Concepts", labelWidth: 63, iconSpace: 4, Icon: Lightbulb },
  profile: { label: "Profile", labelWidth: 42, iconSpace: 0, Icon: CircleUserRound },
};

const MARGIN = 16;
const GAP = 10; // between the tabs and the Quick Capture button
const PADDING = 6;
const SHADOW = "0 6px 24px rgba(0, 0, 0, 0.22)";
const ICON = 22;
const LABEL_GAP = 7;
const SIDE = 16; // the room on each side of the active tab's icon and label, whatever the label
const MAX_FONT_SCALE = 1.1;

/** Changing tabs: the old screen fades as it moves aside, and the new one glides in from the tab's side. */
const glide: BottomTabNavigationOptions = {
  animation: "shift",
  transitionSpec: { animation: "timing", config: { duration: GLIDE.duration, easing: Easing.bezier(...IOS_CURVE) } },
  sceneStyleInterpolator: ({ current }) => ({
    sceneStyle: {
      opacity: current.progress.interpolate({ inputRange: [-1, -0.6, 0, 0.6, 1], outputRange: [0, 0, 1, 0, 0] }),
      transform: [{ translateX: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [-90, 0, 90] }) }],
    },
  }),
};

function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const color = useColor();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  // The active tab wraps its icon and label, and the others share what is left. `position` glides from one
  // tab's number to the next, and the widths, labels and blue highlight all follow it.
  const { width: screen, fontScale } = useWindowDimensions();
  const room = screen - 2 * MARGIN - 2 * PADDING - GAP - TAB_BAR_HEIGHT;
  const labels = state.routes.map((route) => Math.ceil((TABS[route.name as keyof typeof TABS]?.labelWidth ?? 0) * Math.min(fontScale, MAX_FONT_SCALE)));
  const wide = labels.map((label, index) => 2 * SIDE + ICON + LABEL_GAP + label - (TABS[state.routes[index].name as keyof typeof TABS]?.iconSpace ?? 0));
  const rest = wide.map((width) => (room - width) / (wide.length - 1)); // each other tab, while this one is active
  const stops = wide.map((_, index) => index);
  const position = useSharedValue(state.index);
  useEffect(() => {
    position.value = withTiming(state.index, GLIDE);
  }, [position, state.index]);
  const restWidth = useDerivedValue(() => interpolate(position.value, stops, rest));
  const highlight = useAnimatedStyle(() => ({
    width: interpolate(position.value, stops, wide),
    transform: [{ translateX: interpolate(position.value, stops, stops.map((index) => index * rest[index])) }],
  }));
  return (
    <View pointerEvents="box-none" style={[styles.row, { bottom: tabBarBottom(insets.bottom) }]}>
      <View style={styles.bar}>
        <Animated.View style={[styles.highlight, highlight]} />
        {state.routes.map((route, index) => {
          const tab = TABS[route.name as keyof typeof TABS];
          if (!tab) return null;
          const active = state.index === index;
          return (
            <Tab
              key={route.key}
              {...tab}
              index={index}
              position={position}
              restWidth={restWidth}
              wide={wide[index]}
              labelWidth={labels[index]}
              active={active}
              onPress={() => {
                const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                if (!active && !event.defaultPrevented) navigateToTab(route.key);
              }}
            />
          );
        })}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Quick Capture" onPress={() => router.push("/capture")} style={({ pressed }) => [styles.capture, pressed && { opacity: 0.85 }]}>
        <Plus color={color.onFill} size={28} />
      </Pressable>
    </View>
  );
}

type TabProps = (typeof TABS)[keyof typeof TABS] & { index: number; position: SharedValue<number>; restWidth: SharedValue<number>; wide: number; active: boolean; onPress: () => void };

function Tab({ label, Icon, index, position, restWidth, wide, labelWidth, iconSpace, active, onPress }: TabProps) {
  const color = useColor();
  const styles = useStyles();
  // 1 when this is the active tab, 0 when it isn't, and in between while gliding.
  const near = useDerivedValue(() => Math.max(0, 1 - Math.abs(position.value - index)));
  const size = useAnimatedStyle(() => ({ width: wide * near.value + restWidth.value * (1 - near.value) }));
  const text = useAnimatedStyle(() => ({ width: (LABEL_GAP + labelWidth) * near.value, opacity: near.value }));
  const icon = useAnimatedStyle(() => ({ marginLeft: -iconSpace * near.value }));
  const lit = useAnimatedStyle(() => ({ opacity: near.value }));
  return (
    <Animated.View style={size}>
      <Pressable accessibilityRole="tab" accessibilityState={{ selected: active }} accessibilityLabel={label} style={styles.tab} onPress={onPress}>
        <Animated.View style={icon}>
          <Icon color={color.muted} size={ICON} strokeWidth={1.75} />
          <Animated.View style={[StyleSheet.absoluteFill, lit]}>
            <Icon color={color.onFill} size={ICON} strokeWidth={1.75} />
          </Animated.View>
        </Animated.View>
        <Animated.View style={[{ overflow: "hidden" }, text]}>
          <Txt bold size={13} tone="onFill" numberOfLines={1} ellipsizeMode="clip" maxFontSizeMultiplier={MAX_FONT_SCALE} style={{ width: LABEL_GAP + labelWidth + 2, paddingLeft: LABEL_GAP }}>
            {label}
          </Txt>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

export const unstable_settings = { anchor: "concepts" };

export default function TabsLayout() {
  useReminderTaps();
  const color = useColor();
  const still = useReducedMotion();
  return (
    <Tabs backBehavior="initialRoute" tabBar={(props) => <TabBar {...props} />} screenOptions={{ ...(!still && glide), lazy: false, headerShown: false, sceneStyle: { backgroundColor: color.bg } }}>
      <Tabs.Screen name="universe" />
      <Tabs.Screen name="discoveries" />
      <Tabs.Screen name="concepts" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}

const useStyles = makeStyles((color) =>
  StyleSheet.create({
    row: { position: "absolute", left: MARGIN, right: MARGIN, flexDirection: "row", gap: GAP },
    bar: {
      flex: 1,
      height: TAB_BAR_HEIGHT,
      flexDirection: "row",
      alignItems: "center",
      borderRadius: TAB_BAR_HEIGHT / 2,
      backgroundColor: color.bar,
      paddingHorizontal: PADDING,
      boxShadow: SHADOW,
    },
    tab: { height: TAB_BAR_HEIGHT, flexDirection: "row", alignItems: "center", justifyContent: "center" },
    highlight: { position: "absolute", left: PADDING, height: 52, borderRadius: 26, backgroundColor: color.fill },
    capture: { width: TAB_BAR_HEIGHT, height: TAB_BAR_HEIGHT, borderRadius: TAB_BAR_HEIGHT / 2, alignItems: "center", justifyContent: "center", backgroundColor: color.fill, boxShadow: SHADOW },
  }),
);
