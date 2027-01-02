import { type ComponentProps, type ReactNode, useState } from "react";
import { ActivityIndicator, Pressable, type StyleProp, Text, TextInput, View, type ViewStyle, StyleSheet } from "react-native";
import { DotArt, DotLoader } from "@/components/Dots";
import { messageFor } from "@/lib/api";
import { tap } from "@/lib/touch";
import { makeStyles, font, useColor, useTheme } from "@/lib/theme";

type Tone = "ink" | "soft" | "muted" | "accent" | "onFill" | "onFillSoft" | "personal" | "verifiedTint" | "proposedTint" | "personalTint";

export function Txt({ bold, size = 15, tone = "ink", style, ...props }: ComponentProps<typeof Text> & { bold?: boolean; size?: number; tone?: Tone }) {
  const color = useColor();
  return <Text {...props} style={[{ fontFamily: bold ? font.bold : font.body, fontSize: size, lineHeight: Math.round(size * 1.4), color: color[tone] }, style]} />;
}

export function Title({ size = 34, style, ...props }: ComponentProps<typeof Text> & { size?: number }) {
  const color = useColor();
  return <Text accessibilityRole="header" {...props} style={[{ fontFamily: font.display, fontSize: size, lineHeight: Math.round(size * 1.2), letterSpacing: 0.8, color: color.ink }, style]} />;
}

export function Label({ children, optional }: { children: ReactNode; optional?: boolean }) {
  return (
    <Txt size={14} tone="soft">
      {children}
      {optional && <Txt size={14} tone="muted"> · optional</Txt>}
    </Txt>
  );
}

/** The name of a part of a page, with what can be done there at its end. */
export function Heading({ children, action }: { children: string; action?: ReactNode }) {
  return (
    <View style={{ minHeight: 44, flexDirection: "row", alignItems: "center" }}>
      <Title size={27} style={{ flex: 1 }}>{children}</Title>
      {action}
    </View>
  );
}

const useLooks = makeStyles((color) =>
  StyleSheet.create({
    primary: { backgroundColor: color.fill },
    secondary: { backgroundColor: color.raised },
    tinted: { backgroundColor: color.tint },
    quiet: { paddingHorizontal: 0 },
    // For pages that are dark in both themes.
    white: { backgroundColor: "#ffffff" },
    glass: { backgroundColor: "#ffffff2e" },
  }),
);
const TONES = { primary: "onFill", secondary: "ink", tinted: "accent", quiet: "muted", white: "ink", glass: "onFill" } as const;

export function Button({ title, icon, look = "secondary", busy, disabled, onPress, style }: { title: string; icon?: ReactNode; look?: keyof typeof TONES; busy?: boolean; disabled?: boolean; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  const color = useColor();
  const styles = useStyles();
  const box = useLooks()[look];
  const tone = TONES[look];
  const ink = look === "white" ? "#0d1017" : color[tone];
  const off = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy }}
      disabled={off}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [styles.button, box, (pressed || off) && { opacity: 0.6 }, style]}
    >
      {busy ? <ActivityIndicator color={ink} /> : (
        <>
          {icon}
          <Txt bold style={{ color: ink }}>{title}</Txt>
        </>
      )}
    </Pressable>
  );
}

export function Field({ style, large, onFocus, onBlur, ...props }: ComponentProps<typeof TextInput> & { large?: boolean }) {
  const color = useColor();
  const { scheme } = useTheme();
  const styles = useStyles();
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      placeholderTextColor={color.muted}
      cursorColor={color.accent}
      selectionColor={color.muted}
      keyboardAppearance={scheme}
      {...props}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      style={[styles.field, large && { minHeight: 56, fontSize: 19 }, props.multiline && styles.multiline, focused && { borderColor: color.accent }, style]}
    />
  );
}

export function Notice({ children, alert }: { children: ReactNode; alert?: boolean }) {
  const styles = useStyles();
  return (
    <View accessibilityLiveRegion={alert ? "assertive" : "polite"} style={styles.notice}>
      <Txt bold={alert} tone={alert ? "ink" : "soft"}>{children}</Txt>
    </View>
  );
}

/** What a page says when there is nothing on it yet. */
export function Empty({ children }: { children: ReactNode }) {
  const color = useColor();
  return (
    <View style={{ alignItems: "center", gap: 20, paddingVertical: 36, paddingHorizontal: 20 }}>
      <View style={{ overflow: "hidden", borderRadius: 90 }}>
        <DotArt words="empty" form="hole" width={180} height={180} gap={10} color={color.accent} />
      </View>
      <Txt tone="soft" style={{ textAlign: "center", maxWidth: 300 }}>{children}</Txt>
    </View>
  );
}

/** Shown until data arrives: moving dots, or what went wrong with a way to retry. */
export function Loading({ error, retry }: { error?: unknown; retry: () => void }) {
  const styles = useStyles();
  if (!error) return <DotLoader />;
  return (
    <View style={[styles.empty, { gap: 14 }]}>
      <Txt tone="muted">{messageFor(error)}</Txt>
      <Button title="Try again" onPress={retry} />
    </View>
  );
}

const useStyles = makeStyles((color) =>
  StyleSheet.create({
    button: { minHeight: 50, flexDirection: "row", gap: 10, borderRadius: 25, paddingHorizontal: 20, alignItems: "center", justifyContent: "center" },
    field: { minHeight: 50, borderRadius: 14, borderWidth: 2, borderColor: "transparent", backgroundColor: color.field, paddingHorizontal: 14, paddingVertical: 10, fontFamily: font.body, fontSize: 15, color: color.ink },
    multiline: { minHeight: 76, textAlignVertical: "top" },
    notice: { borderRadius: 14, backgroundColor: color.chip, paddingHorizontal: 16, paddingVertical: 12 },
    empty: { borderRadius: 18, backgroundColor: color.panel, padding: 20 },
  }),
);
