import { useRouter } from "expo-router";
import { type BottomTabBarProps, Tabs } from "expo-router/js-tabs";
import { Compass, Library, Lightbulb, Orbit, Plus } from "lucide-react-native";
import { Fragment } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Txt } from "@/components/ui";
import { color } from "@/lib/theme";

const TABS = {
  universe: { label: "Universe", Icon: Orbit },
  discoveries: { label: "Discoveries", Icon: Compass },
  concepts: { label: "Concepts", Icon: Lightbulb },
  sources: { label: "Sources", Icon: Library },
};

function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom }]}>
      {state.routes.map((route, index) => {
        const tab = TABS[route.name as keyof typeof TABS];
        if (!tab) return null;
        const active = state.index === index;
        return (
          <Fragment key={route.key}>
            {index === 2 && (
              <View style={styles.tab}>
                <Pressable accessibilityRole="button" accessibilityLabel="Quick Capture" onPress={() => router.push("/capture")} style={({ pressed }) => [styles.capture, pressed && { backgroundColor: color.soft }]}>
                  <Plus color={color.bg} size={26} />
                </Pressable>
              </View>
            )}
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={tab.label}
              style={styles.tab}
              onPress={() => {
                const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                if (!active && !event.defaultPrevented) navigateToTab(route.key);
              }}
            >
              <View style={[styles.icon, active && { backgroundColor: color.chip }]}>
                <tab.Icon color={active ? color.white : color.muted} size={22} strokeWidth={active ? 2.25 : 1.75} />
              </View>
              <Txt bold={active} size={11} tone={active ? "white" : "muted"} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                {tab.label}
              </Txt>
            </Pressable>
          </Fragment>
        );
      })}
    </View>
  );
}

export const unstable_settings = { anchor: "concepts" };

export default function TabsLayout() {
  return (
    <Tabs backBehavior="initialRoute" tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: color.bg } }}>
      <Tabs.Screen name="universe" />
      <Tabs.Screen name="discoveries" />
      <Tabs.Screen name="concepts" />
      <Tabs.Screen name="sources" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", backgroundColor: color.side, borderTopWidth: 1, borderTopColor: color.raised, paddingHorizontal: 4 },
  tab: { flex: 1, height: 66, alignItems: "center", justifyContent: "center", gap: 3 },
  icon: { width: 54, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  capture: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center", backgroundColor: color.white },
});
