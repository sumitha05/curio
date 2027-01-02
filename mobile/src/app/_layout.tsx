import { SplashScreen, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect } from "react";
import { Platform } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { UpdatePrompt } from "@/components/UpdatePrompt";
import { SYNAPSE } from "@/lib/features";
import { RevisionProvider } from "@/lib/revision";
import { SessionProvider, useSession } from "@/lib/session";
import { UpdateProvider } from "@/lib/update";
import { ThemeProvider, useColor, useTheme } from "@/lib/theme";

SplashScreen.preventAutoHideAsync();

// Every other screen that needs someone signed in. One that is missing here would stay open after signing out.
const SIGNED_IN_ONLY = ["activity", "blocked", "brain-color", "edit-profile", "insights", "note-card", "people", "person/[handle]", "recap/[period]", "recaps", "revise/index", "settings", "shared/[id]", "support"];

// Keeps the tabs underneath when Curio is opened straight into a screen, such as by sharing to it.
export const unstable_settings = { anchor: "(tabs)" };

export default function RootLayout() {
  return (
    <ThemeProvider>
      <Root />
    </ThemeProvider>
  );
}

function Root() {
  const color = useColor();
  const { scheme } = useTheme();
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(color.bg).catch(() => {});
  }, [color]);
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: color.bg }}>
      <UpdateProvider>
        <SessionProvider>
          <RevisionProvider>
            <StatusBar style={scheme === "dark" ? "light" : "dark"} />
            <Screens />
            <UpdatePrompt />
          </RevisionProvider>
        </SessionProvider>
      </UpdateProvider>
    </GestureHandlerRootView>
  );
}

function Screens() {
  const color = useColor();
  const { scheme } = useTheme();
  const { session, loading } = useSession();
  useEffect(() => {
    if (!loading) SplashScreen.hide();
  }, [loading]);
  if (loading) return null; // the splash screen is still up

  // On an iPhone each screen decides how the clock at the top looks. Android follows <StatusBar>.
  const clock = (style: "light" | "dark") => (Platform.OS === "ios" ? { statusBarStyle: style } : {});
  // A sheet that isn't full height floats on an iPhone, with a gap around it. Full height reaches from edge to edge.
  const high = (part: number) => [Platform.OS === "ios" ? 1 : part];
  return (
    <Stack screenOptions={{ ...clock(scheme === "dark" ? "light" : "dark"), headerShown: false, animation: "ios_from_right", contentStyle: { backgroundColor: color.bg } }}>
      <Stack.Protected guard={!!session && !session.welcome} redirectTo="welcome">
        <Stack.Screen name="index" />
        <Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
        <Stack.Screen name="capture" options={{ presentation: "formSheet", sheetAllowedDetents: high(0.94), sheetCornerRadius: 28, contentStyle: { backgroundColor: color.panel } }} />
        <Stack.Screen name="concept/[id]" />
        <Stack.Screen name="cover" options={{ presentation: "formSheet", sheetAllowedDetents: high(0.7), sheetCornerRadius: 28, contentStyle: { backgroundColor: color.panel } }} />
        <Stack.Screen name="note" />
        <Stack.Screen name="revise/[id]" />
        {SIGNED_IN_ONLY.map((name) => (
          <Stack.Screen key={name} name={name} options={name === "recap/[period]" ? clock("light") : undefined} />
        ))}
      </Stack.Protected>
      <Stack.Protected guard={!!session && !session.welcome && SYNAPSE} redirectTo="(tabs)">
        <Stack.Screen name="new-post" />
        <Stack.Screen name="post/[id]" />
      </Stack.Protected>
      <Stack.Protected guard={!session || !!session.welcome} redirectTo="(tabs)">
        <Stack.Screen name="welcome" options={{ animation: "fade" }} />
      </Stack.Protected>
    </Stack>
  );
}
