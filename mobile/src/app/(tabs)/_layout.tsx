import { createStandardRouterNavigator, type NavigatorContentProps, TabRouter, unstable_useReconcileTabHistory, useRouter } from "expo-router";
import { Brain, CircleUserRound, Compass, Lightbulb, Plus, Zap } from "lucide-react-native";
import { type ReactNode, useEffect } from "react";
import { Pressable, useWindowDimensions, View, StyleSheet } from "react-native";
import Animated, { interpolate, type SharedValue, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnUI } from "react-native-worklets";
import { OfflineLabel } from "@/components/OfflineLabel";
import { Txt } from "@/components/ui";
import { SYNAPSE } from "@/lib/features";
import { TAB_GLIDE } from "@/lib/motion";
import { useReminderTaps } from "@/lib/revision";
import { TAB_BAR_HEIGHT, tabBarBottom } from "@/lib/tab-bar";
import { makeStyles, useColor } from "@/lib/theme";
import { tap, tick } from "@/lib/touch";

// `labelWidth` is the label's width at the size used in the bar. `iconSpace` is the extra blank space left of a
// narrow icon, which is taken off the active tab so every side looks the same.
const TABS = {
  universe: { label: "Brain", labelWidth: 34, iconSpace: 0, Icon: Brain },
  synapse: { label: "Synapse", labelWidth: 57, iconSpace: 3, Icon: Zap },
  discoveries: { label: "Curios", labelWidth: 42, iconSpace: 0, Icon: Compass },
  concepts: { label: "Concepts", labelWidth: 63, iconSpace: 4, Icon: Lightbulb },
  profile: { label: "Profile", labelWidth: 42, iconSpace: 0, Icon: CircleUserRound },
};

const NAMES = (Object.keys(TABS) as (keyof typeof TABS)[]).filter((name) => SYNAPSE || name !== "synapse");

const MARGIN = 16;
const GAP = 10; // between the tabs and the Quick Capture button
const PADDING = 6;
const SHADOW = "0 6px 24px rgba(0, 0, 0, 0.22)";
const ICON = 22;
const LABEL_GAP = 7;
const SIDE = 16; // the room on each side of the active tab's icon and label, whatever the label
const MAX_FONT_SCALE = 1.1;

/** A change of tabs: `to` comes in beside `from`. They start with the highlight at `start` and `from` at `x` screens from its place. */
type Turn = { from: number; to: number; start: number; x: number };

/** How many screens the tab with this number is from its place, with the highlight at `position`. */
function away(index: number, { from, to, start, x }: Turn, position: number) {
  "worklet";
  const left = start === to ? 0 : (to - position) / (to - start); // 1 at the start, 0 when it is done
  const side = to > from ? 1 : -1;
  if (index === to) return from === to ? 0 : (x + side) * left;
  if (index === from) return x * left - side * (1 - left);
  return index < to ? -1 : 1;
}

type Props = NavigatorContentProps<object, { tabPress: { data: undefined; canPreventDefault: true } }, object, { preload: (name: string) => void }>;

/** The tabs side by side, and the bar. One number moves the screens, the highlight and the labels, so they stay together.
 * The screens are all kept drawn and in the same order, because Android would clear the brain if its screen were moved in the list. */
function TabsContent({ state, descriptors, actions, emitter, preload }: Props) {
  unstable_useReconcileTabHistory();
  const color = useColor();
  const { width } = useWindowDimensions();
  const index = Math.max(0, NAMES.indexOf(state.routes[state.index]?.name as keyof typeof TABS));
  const position = useSharedValue(index);
  const turn = useSharedValue<Turn>({ from: index, to: index, start: index, x: 0 });
  useEffect(() => {
    scheduleOnUI(() => {
      "worklet";
      const { to } = turn.value;
      if (to === index) return;
      // A tab chosen while the screens still move carries on from where they are.
      turn.value = { from: to, to: index, start: position.value, x: away(to, turn.value, position.value) };
      position.value = withTiming(index, TAB_GLIDE);
    });
  }, [index, position, turn]);
  const missing = NAMES.filter((name) => !state.routes.some((route) => route.name === name)).join();
  useEffect(() => {
    for (const name of missing ? missing.split(",") : []) preload(name);
  }, [missing, preload]);
  return (
    <View style={{ flex: 1, overflow: "hidden", backgroundColor: color.bg }}>
      {NAMES.map((name, at) => {
        const route = state.routes.find((one) => one.name === name);
        return (
          <Scene key={name} index={at} front={at === index} width={width} position={position} turn={turn}>
            {route && descriptors[route.key]?.render()}
          </Scene>
        );
      })}
      <OfflineLabel />
      <TabBar
        index={index}
        position={position}
        onPick={(name) => {
          const event = emitter.emit({ type: "tabPress", target: state.routes.find((one) => one.name === name)?.key, canPreventDefault: true });
          if (name !== NAMES[index] && !event.defaultPrevented) actions.navigate(name);
        }}
      />
    </View>
  );
}

function Scene({ index, front, width, position, turn, children }: { index: number; front: boolean; width: number; position: SharedValue<number>; turn: SharedValue<Turn>; children: ReactNode }) {
  const place = useAnimatedStyle(() => ({ transform: [{ translateX: away(index, turn.value, position.value) * width }] }));
  return (
    <Animated.View collapsable={false} aria-hidden={!front} importantForAccessibility={front ? "auto" : "no-hide-descendants"} pointerEvents={front ? "auto" : "none"} style={[StyleSheet.absoluteFill, place]}>
      {children}
    </Animated.View>
  );
}

const CurioTabs = createStandardRouterNavigator(TabsContent, TabRouter, {
  createProps: ({ dispatch }) => ({ preload: (name: string) => dispatch({ type: "PRELOAD", payload: { name } }) }),
});

function TabBar({ index: current, position, onPick }: { index: number; position: SharedValue<number>; onPick: (name: keyof typeof TABS) => void }) {
  const color = useColor();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  // The active tab wraps its icon and label, and the others share what is left. `position` glides from one
  // tab's number to the next, and the widths, labels and blue highlight all follow it.
  const { width: screen, fontScale } = useWindowDimensions();
  const room = screen - 2 * MARGIN - 2 * PADDING - GAP - TAB_BAR_HEIGHT;
  const labels = NAMES.map((name) => Math.ceil(TABS[name].labelWidth * Math.min(fontScale, MAX_FONT_SCALE)));
  const wide = labels.map((label, index) => 2 * SIDE + ICON + LABEL_GAP + label - TABS[NAMES[index]].iconSpace);
  const rest = wide.map((width) => (room - width) / (wide.length - 1)); // each other tab, while this one is active
  const stops = wide.map((_, index) => index);
  const restWidth = useDerivedValue(() => interpolate(position.value, stops, rest));
  const highlight = useAnimatedStyle(() => ({
    width: interpolate(position.value, stops, wide),
    transform: [{ translateX: interpolate(position.value, stops, stops.map((index) => index * rest[index])) }],
  }));
  return (
    <View pointerEvents="box-none" style={[styles.row, { bottom: tabBarBottom(insets.bottom) }]}>
      <View style={styles.bar}>
        <Animated.View style={[styles.highlight, highlight]} />
        {NAMES.map((name, index) => (
          <Tab
            key={name}
            {...TABS[name]}
            index={index}
            position={position}
            restWidth={restWidth}
            wide={wide[index]}
            labelWidth={labels[index]}
            active={current === index}
            onPress={() => {
              tick();
              onPick(name);
            }}
          />
        ))}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Quick Capture" onPress={() => {
          tap();
          router.push("/capture");
        }} style={({ pressed }) => [styles.capture, pressed && { opacity: 0.85 }]}>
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

export const unstable_settings = { anchor: "universe" };

export default function TabsLayout() {
  useReminderTaps();
  return (
    <CurioTabs backBehavior="initialRoute">
      {NAMES.filter((name) => name !== "synapse").map((name) => (
        <CurioTabs.Screen key={name} name={name} />
      ))}
      <CurioTabs.Protected guard={SYNAPSE}>
        <CurioTabs.Screen name="synapse" />
      </CurioTabs.Protected>
    </CurioTabs>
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
