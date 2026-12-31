import { type ComponentProps, type ReactNode, useState } from "react";
import { ActivityIndicator, Pressable, type StyleProp, StyleSheet, Text, TextInput, View, type ViewStyle } from "react-native";
import { messageFor } from "@/lib/api";
import { color, font } from "@/lib/theme";

type Tone = "ink" | "soft" | "muted" | "accent" | "onAccent" | "onAccentSoft";

export function Txt({ bold, size = 15, tone = "ink", style, ...props }: ComponentProps<typeof Text> & { bold?: boolean; size?: number; tone?: Tone }) {
  return <Text {...props} style={[{ fontFamily: bold ? font.bold : font.body, fontSize: size, lineHeight: Math.round(size * 1.4), color: color[tone] }, style]} />;
}

export function Title({ size = 34, style, ...props }: ComponentProps<typeof Text> & { size?: number }) {
  return <Text accessibilityRole="header" {...props} style={[{ fontFamily: font.display, fontSize: size, lineHeight: Math.round(size * 1.2), letterSpacing: 0.8, color: color.accent }, style]} />;
}

export function Label({ children, optional }: { children: ReactNode; optional?: boolean }) {
  return (
    <Txt size={14} tone="soft">
      {children}
      {optional && <Txt size={14} tone="muted"> · optional</Txt>}
    </Txt>
  );
}

export function Eyebrow({ children }: { children: string }) {
  return (
    <Txt bold size={12} tone="muted" accessibilityRole="header" style={{ letterSpacing: 1, textTransform: "uppercase" }}>
      {children}
    </Txt>
  );
}

const LOOKS = {
  primary: { box: { backgroundColor: color.accent }, tone: "onAccent" },
  secondary: { box: { backgroundColor: color.raised }, tone: "ink" },
  outline: { box: { borderWidth: 1, borderColor: color.accent, backgroundColor: color.panel }, tone: "accent" },
  quiet: { box: { paddingHorizontal: 0 }, tone: "muted" },
  // For buttons on a blue background.
  onAccent: { box: { backgroundColor: color.onAccent }, tone: "accent" },
  onAccentOutline: { box: { borderWidth: 1, borderColor: color.onAccent }, tone: "onAccent" },
} as const;

export function Button({ title, look = "secondary", busy, disabled, onPress, style }: { title: string; look?: keyof typeof LOOKS; busy?: boolean; disabled?: boolean; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  const { box, tone } = LOOKS[look];
  const off = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [styles.button, box, (pressed || off) && { opacity: 0.6 }, style]}
    >
      {busy ? <ActivityIndicator color={color[tone]} /> : <Txt bold tone={tone}>{title}</Txt>}
    </Pressable>
  );
}

export function Field({ style, large, onFocus, onBlur, ...props }: ComponentProps<typeof TextInput> & { large?: boolean }) {
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      placeholderTextColor={color.muted}
      selectionColor={color.line}
      keyboardAppearance="light"
      {...props}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      style={[styles.field, large && { minHeight: 56, fontSize: 19 }, props.multiline && styles.multiline, focused && { borderColor: color.accent, borderWidth: 2, paddingHorizontal: 15 }, style]}
    />
  );
}

export function Notice({ children, alert }: { children: ReactNode; alert?: boolean }) {
  return (
    <View accessibilityLiveRegion={alert ? "assertive" : "polite"} style={styles.notice}>
      <Txt bold={alert} tone={alert ? "ink" : "soft"}>{children}</Txt>
    </View>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <View style={styles.empty}>
      <Txt tone="muted">{children}</Txt>
    </View>
  );
}

/** Shown until data arrives: a spinner, or what went wrong with a way to retry. */
export function Loading({ error, retry }: { error?: unknown; retry: () => void }) {
  if (!error) return <ActivityIndicator color={color.muted} style={{ padding: 40 }} />;
  return (
    <View style={[styles.empty, { gap: 14 }]}>
      <Txt tone="muted">{messageFor(error)}</Txt>
      <Button title="Try again" onPress={retry} />
    </View>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 50, borderRadius: 25, paddingHorizontal: 20, alignItems: "center", justifyContent: "center" },
  field: { minHeight: 50, borderRadius: 14, borderWidth: 1, borderColor: color.line, backgroundColor: color.panel, paddingHorizontal: 16, paddingVertical: 10, fontFamily: font.body, fontSize: 15, color: color.ink },
  multiline: { minHeight: 76, textAlignVertical: "top" },
  notice: { borderRadius: 14, backgroundColor: color.chip, paddingHorizontal: 16, paddingVertical: 12 },
  empty: { borderRadius: 18, borderWidth: 1, borderStyle: "dashed", borderColor: color.line, padding: 20 },
});
