import { useRouter } from "expo-router";
import { type BottomTabBarProps, Tabs } from "expo-router/js-tabs";
import { Compass, Library, Lightbulb, Orbit, Plus } from "lucide-react-native";
import { Fragment } from "react";
import { Pressable, useWindowDimensions, View, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Txt } from "@/components/ui";
import { TAB_BAR_HEIGHT, tabBarBottom } from "@/lib/tab-bar";
import { makeStyles, useColor } from "@/lib/theme";

const TABS = {
  universe: { label: "Universe", Icon: Orbit },
  discoveries: { label: "Discoveries", Icon: Compass },
  concepts: { label: "Concepts", Icon: Lightbulb },
  sources: { label: "Sources", Icon: Library },
};

const MARGIN = 16;
const PADDING = 8;
const CAPTURE_WIDTH = 54;
const ACTIVE_TAB = 2.6; // times as wide as the others

function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const color = useColor();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  // Exact widths, because flex sizes go stale when the active tab changes. The active tab fits its label.
  const tabWidth = (useWindowDimensions().width - 2 * MARGIN - 2 * PADDING - 2 - CAPTURE_WIDTH) / (3 + ACTIVE_TAB);
  return (
    <View style={[styles.bar, { bottom: tabBarBottom(insets.bottom) }]}>
      {state.routes.map((route, index) => {
        const tab = TABS[route.name as keyof typeof TABS];
        if (!tab) return null;
        const active = state.index === index;
        return (
          <Fragment key={route.key}>
            {index === 2 && (
              <View style={styles.captureTab}>
                <Pressable accessibilityRole="button" accessibilityLabel="Quick Capture" onPress={() => router.push("/capture")} style={({ pressed }) => [styles.capture, pressed && { backgroundColor: color.chip }]}>
                  <Plus color={color.accent} size={26} />
                </Pressable>
              </View>
            )}
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={tab.label}
              style={[styles.tab, { width: active ? tabWidth * ACTIVE_TAB : tabWidth }]}
              onPress={() => {
                const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                if (!active && !event.defaultPrevented) navigateToTab(route.key);
              }}
            >
              <View style={[styles.pill, active && styles.active]}>
                <tab.Icon color={active ? color.onFill : color.accent} size={22} strokeWidth={1.75} />
                {active && (
                  <Txt bold size={13} tone="onFill" numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ flexShrink: 1 }}>
                    {tab.label}
                  </Txt>
                )}
              </View>
            </Pressable>
          </Fragment>
        );
      })}
    </View>
  );
}

export const unstable_settings = { anchor: "concepts" };

export default function TabsLayout() {
  const color = useColor();
  return (
    <Tabs backBehavior="initialRoute" tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: color.bg } }}>
      <Tabs.Screen name="universe" />
      <Tabs.Screen name="discoveries" />
      <Tabs.Screen name="concepts" />
      <Tabs.Screen name="sources" />
    </Tabs>
  );
}

const useStyles = makeStyles((color) =>
  StyleSheet.create({
    bar: {
      position: "absolute",
      left: MARGIN,
      right: MARGIN,
      height: TAB_BAR_HEIGHT,
      flexDirection: "row",
      alignItems: "center",
      borderRadius: TAB_BAR_HEIGHT / 2,
      borderWidth: 1,
      borderColor: color.accent,
      backgroundColor: color.bg,
      paddingHorizontal: PADDING,
    },
    tab: { height: TAB_BAR_HEIGHT, justifyContent: "center" },
    captureTab: { width: CAPTURE_WIDTH, alignItems: "center" },
    pill: { height: 50, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 },
    active: { borderRadius: 25, paddingHorizontal: 6, backgroundColor: color.fill },
    capture: { width: 50, height: 50, borderRadius: 25, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: color.accent, backgroundColor: color.panel },
  }),
);
