import { SplashScreen, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { UpdatePrompt } from "@/components/UpdatePrompt";
import { SessionProvider, useSession } from "@/lib/session";
import { UpdateProvider } from "@/lib/update";
import { ThemeProvider, useColor, useTheme } from "@/lib/theme";

SplashScreen.preventAutoHideAsync();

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
          <StatusBar style={scheme === "dark" ? "light" : "dark"} />
          <Screens />
          <UpdatePrompt />
        </SessionProvider>
      </UpdateProvider>
    </GestureHandlerRootView>
  );
}

function Screens() {
  const color = useColor();
  const { session, loading } = useSession();
  useEffect(() => {
    if (!loading) SplashScreen.hide();
  }, [loading]);
  if (loading) return null; // the splash screen is still up

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg } }}>
      <Stack.Protected guard={!!session} redirectTo="sign-in">
        <Stack.Screen name="index" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="capture" options={{ animation: "slide_from_bottom" }} />
        <Stack.Screen name="concept/[id]" />
        <Stack.Screen name="account" />
      </Stack.Protected>
      <Stack.Protected guard={!session} redirectTo="(tabs)">
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
    </Stack>
  );
}
