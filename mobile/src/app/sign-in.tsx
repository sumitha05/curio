import { useState } from "react";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, Notice, Title, Txt } from "@/components/ui";
import { ApiError, messageFor } from "@/lib/api";
import { type Method, useSession } from "@/lib/session";
import { color } from "@/lib/theme";

export default function SignIn() {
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
    <SafeAreaView style={{ flex: 1, justifyContent: "center", padding: 24, backgroundColor: color.bg }}>
      <View style={{ gap: 20, borderRadius: 20, backgroundColor: color.panel, padding: 28 }}>
        <Title size={46}>Curio</Title>
        <Txt tone="muted">Make curiosity visible, interconnected and reusable.</Txt>
        {error && <Notice alert>{error}</Notice>}
        <View style={{ gap: 12 }}>
          <Button look="primary" title="Continue with Google" busy={busy === "google"} disabled={busy !== null} onPress={() => start("google")} />
          <Button title="Continue with GitHub" busy={busy === "github"} disabled={busy !== null} onPress={() => start("github")} />
        </View>
      </View>
    </SafeAreaView>
  );
}
