import { SplashScreen, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SessionProvider, useSession } from "@/lib/session";
import { color } from "@/lib/theme";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: color.bg }}>
      <SessionProvider>
        <StatusBar style="light" />
        <Screens />
      </SessionProvider>
    </GestureHandlerRootView>
  );
}

function Screens() {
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
