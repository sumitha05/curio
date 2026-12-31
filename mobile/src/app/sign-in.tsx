import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Logo } from "@/components/Logo";
import { Button, Notice, Title, Txt } from "@/components/ui";
import { ApiError, messageFor } from "@/lib/api";
import { type Method, useSession } from "@/lib/session";
import { useColor } from "@/lib/theme";

export default function SignIn() {
  const color = useColor();
  const { signIn } = useSession();
  const [busy, setBusy] = useState<Method | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function start(method: Method) {
    setBusy(method);
    setError(null);
    try {
      await signIn(method);
    } catch (e) {
      setError(e instanceof ApiError && e.code === "sign-in-failed" ? "Sign-in didn’t work. Please try again." : messageFor(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, overflow: "hidden", backgroundColor: color.fill }}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "space-between", gap: 32, padding: 28, paddingTop: 48 }}>
        <View style={{ gap: 6 }}>
          <Title size={76} style={{ color: color.onFill }}>Curio</Title>
          <Txt size={18} tone="onFillSoft">Make curiosity visible, interconnected and reusable.</Txt>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Logo size={260} color={color.onFill} />
        </View>
        <View style={{ gap: 12 }}>
          {error && <Notice alert>{error}</Notice>}
          <Button look="onFill" title="Continue with Google" busy={busy === "google"} disabled={busy !== null} onPress={() => start("google")} />
          <Button look="onFillOutline" title="Continue with GitHub" busy={busy === "github"} disabled={busy !== null} onPress={() => start("github")} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
