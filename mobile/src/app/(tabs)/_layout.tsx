import { useRouter } from "expo-router";
import { type BottomTabBarProps, type BottomTabNavigationOptions, Tabs } from "expo-router/js-tabs";
import { Compass, Library, Lightbulb, Orbit, Plus } from "lucide-react-native";
import { useEffect } from "react";
import { Easing, Pressable, useWindowDimensions, View, StyleSheet } from "react-native";
import Animated, { type SharedValue, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Txt } from "@/components/ui";
import { IOS_CURVE, iosEasing } from "@/lib/motion";
import { TAB_BAR_HEIGHT, tabBarBottom } from "@/lib/tab-bar";
import { makeStyles, useColor } from "@/lib/theme";

const TABS = {
  universe: { label: "Universe", Icon: Orbit },
  discoveries: { label: "Discoveries", Icon: Compass },
  concepts: { label: "Concepts", Icon: Lightbulb },
  sources: { label: "Sources", Icon: Library },
};

const MARGIN = 16;
const GAP = 10; // between the tabs and the Quick Capture button
const PADDING = 6;
const SHADOW = "0 6px 24px rgba(0, 0, 0, 0.22)";
const ACTIVE_TAB = 2.8; // times as wide as the others
const ICON = 22;
const DURATION = 420;

/** Changing tabs: the old screen fades as it moves aside, and the new one glides in from the tab's side. */
const glide: BottomTabNavigationOptions = {
  animation: "shift",
  transitionSpec: { animation: "timing", config: { duration: DURATION, easing: Easing.bezier(...IOS_CURVE) } },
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
  // The active tab is wider, to fit its label. `position` glides from one tab's number to the next,
  // and the widths, labels and blue highlight all follow it.
  const tabWidth = (useWindowDimensions().width - 2 * MARGIN - 2 * PADDING - GAP - TAB_BAR_HEIGHT) / (3 + ACTIVE_TAB);
  const position = useSharedValue(state.index);
  useEffect(() => {
    position.value = withTiming(state.index, { duration: DURATION, easing: iosEasing });
  }, [position, state.index]);
  const highlight = useAnimatedStyle(() => ({ transform: [{ translateX: position.value * tabWidth }] }));
  return (
    <View pointerEvents="box-none" style={[styles.row, { bottom: tabBarBottom(insets.bottom) }]}>
      <View style={styles.bar}>
        <Animated.View style={[styles.highlight, { width: tabWidth * ACTIVE_TAB }, highlight]} />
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
              width={tabWidth}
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

type TabProps = (typeof TABS)[keyof typeof TABS] & { index: number; position: SharedValue<number>; width: number; active: boolean; onPress: () => void };

function Tab({ label, Icon, index, position, width, active, onPress }: TabProps) {
  const color = useColor();
  const styles = useStyles();
  const labelRoom = width * ACTIVE_TAB - ICON - 20;
  // 1 when this is the active tab, 0 when it isn't, and in between while gliding.
  const near = useDerivedValue(() => Math.max(0, 1 - Math.abs(position.value - index)));
  const size = useAnimatedStyle(() => ({ width: width * (1 + (ACTIVE_TAB - 1) * near.value) }));
  const text = useAnimatedStyle(() => ({ maxWidth: labelRoom * near.value, opacity: near.value }));
  const lit = useAnimatedStyle(() => ({ opacity: near.value }));
  return (
    <Animated.View style={size}>
      <Pressable accessibilityRole="tab" accessibilityState={{ selected: active }} accessibilityLabel={label} style={styles.tab} onPress={onPress}>
        <View>
          <Icon color={color.muted} size={ICON} strokeWidth={1.75} />
          <Animated.View style={[StyleSheet.absoluteFill, lit]}>
            <Icon color={color.onFill} size={ICON} strokeWidth={1.75} />
          </Animated.View>
        </View>
        <Animated.View style={[{ overflow: "hidden" }, text]}>
          <Txt bold size={13} tone="onFill" numberOfLines={1} ellipsizeMode="clip" maxFontSizeMultiplier={1.1} style={{ paddingLeft: 7 }}>
            {label}
          </Txt>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

export const unstable_settings = { anchor: "concepts" };

export default function TabsLayout() {
  const color = useColor();
  const still = useReducedMotion();
  return (
    <Tabs backBehavior="initialRoute" tabBar={(props) => <TabBar {...props} />} screenOptions={{ ...(!still && glide), lazy: false, headerShown: false, sceneStyle: { backgroundColor: color.bg } }}>
      <Tabs.Screen name="universe" />
      <Tabs.Screen name="discoveries" />
      <Tabs.Screen name="concepts" />
      <Tabs.Screen name="sources" />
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
