import { useState } from "react";
import { Linking, ScrollView, useWindowDimensions, View } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { Brain } from "@/components/Brain";
import { Logo } from "@/components/Logo";
import { Button, Notice, Title, Txt } from "@/components/ui";
import { ApiError, messageFor, SITE } from "@/lib/api";
import { type Method, useSession } from "@/lib/session";
import { type Pose, REST } from "@/lib/orbit";
import { useColor } from "@/lib/theme";

export default function SignIn() {
  const color = useColor();
  const { signIn } = useSession();
  const pose = useSharedValue<Pose>(REST);
  const brain = Math.min(460, useWindowDimensions().width * 1.12);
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
    <SafeAreaView style={{ flex: 1, overflow: "hidden", backgroundColor: color.bg }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "space-between", gap: 32, padding: 28, paddingTop: 48 }}>
        <View style={{ gap: 6 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
            <Logo size={58} color={color.accent} />
            <Title size={76}>Curio</Title>
          </View>
          <Txt size={18} tone="soft">Make curiosity visible, interconnected and reusable.</Txt>
        </View>
        <View style={{ alignSelf: "center" }}>
          <Brain width={brain} height={brain * 0.86} pose={pose} facing={null} onTap={() => {}} label="A brain made of dots" />
        </View>
        <View style={{ gap: 12 }}>
          {error && <Notice alert>{error}</Notice>}
          <Button look="primary" title="Continue with Google" busy={busy === "google"} disabled={busy !== null} onPress={() => start("google")} />
          <Button look="tinted" title="Continue with GitHub" busy={busy === "github"} disabled={busy !== null} onPress={() => start("github")} />
          <Txt size={13} tone="muted" style={{ textAlign: "center", lineHeight: 20 }}>
            By continuing, you agree to the <Txt size={13} tone="accent" accessibilityRole="link" onPress={() => Linking.openURL(`${SITE}/terms`)}>terms</Txt> and the <Txt size={13} tone="accent" accessibilityRole="link" onPress={() => Linking.openURL(`${SITE}/privacy`)}>privacy policy</Txt>.
          </Txt>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
