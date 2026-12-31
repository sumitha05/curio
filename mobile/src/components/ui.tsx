import { type ComponentProps, type ReactNode, useState } from "react";
import { ActivityIndicator, Pressable, type StyleProp, Text, TextInput, View, type ViewStyle, StyleSheet } from "react-native";
import { messageFor } from "@/lib/api";
import { makeStyles, font, useColor, useTheme } from "@/lib/theme";

type Tone = "ink" | "soft" | "muted" | "accent" | "fill" | "onFill" | "onFillSoft";

export function Txt({ bold, size = 15, tone = "ink", style, ...props }: ComponentProps<typeof Text> & { bold?: boolean; size?: number; tone?: Tone }) {
  const color = useColor();
  return <Text {...props} style={[{ fontFamily: bold ? font.bold : font.body, fontSize: size, lineHeight: Math.round(size * 1.4), color: color[tone] }, style]} />;
}

export function Title({ size = 34, style, ...props }: ComponentProps<typeof Text> & { size?: number }) {
  const color = useColor();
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

const useLooks = makeStyles((color) =>
  StyleSheet.create({
    primary: { backgroundColor: color.fill },
    secondary: { backgroundColor: color.raised },
    outline: { borderWidth: 1, borderColor: color.accent, backgroundColor: color.panel },
    quiet: { paddingHorizontal: 0 },
    // For buttons on a blue background.
    onFill: { backgroundColor: color.onFill },
    onFillOutline: { borderWidth: 1, borderColor: color.onFill },
  }),
);
const TONES = { primary: "onFill", secondary: "ink", outline: "accent", quiet: "muted", onFill: "fill", onFillOutline: "onFill" } as const;

export function Button({ title, look = "secondary", busy, disabled, onPress, style }: { title: string; look?: keyof typeof TONES; busy?: boolean; disabled?: boolean; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  const color = useColor();
  const styles = useStyles();
  const box = useLooks()[look];
  const tone = TONES[look];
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
  const color = useColor();
  const { scheme } = useTheme();
  const styles = useStyles();
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      placeholderTextColor={color.muted}
      selectionColor={color.line}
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
      style={[styles.field, large && { minHeight: 56, fontSize: 19 }, props.multiline && styles.multiline, focused && { borderColor: color.accent, borderWidth: 2, paddingHorizontal: 15 }, style]}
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

export function Empty({ children }: { children: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.empty}>
      <Txt tone="muted">{children}</Txt>
    </View>
  );
}

/** Shown until data arrives: a spinner, or what went wrong with a way to retry. */
export function Loading({ error, retry }: { error?: unknown; retry: () => void }) {
  const color = useColor();
  const styles = useStyles();
  if (!error) return <ActivityIndicator color={color.muted} style={{ padding: 40 }} />;
  return (
    <View style={[styles.empty, { gap: 14 }]}>
      <Txt tone="muted">{messageFor(error)}</Txt>
      <Button title="Try again" onPress={retry} />
    </View>
  );
}

const useStyles = makeStyles((color) =>
  StyleSheet.create({
    button: { minHeight: 50, borderRadius: 25, paddingHorizontal: 20, alignItems: "center", justifyContent: "center" },
    field: { minHeight: 50, borderRadius: 14, borderWidth: 1, borderColor: color.line, backgroundColor: color.panel, paddingHorizontal: 16, paddingVertical: 10, fontFamily: font.body, fontSize: 15, color: color.ink },
    multiline: { minHeight: 76, textAlignVertical: "top" },
    notice: { borderRadius: 14, backgroundColor: color.chip, paddingHorizontal: 16, paddingVertical: 12 },
    empty: { borderRadius: 18, borderWidth: 1, borderStyle: "dashed", borderColor: color.line, padding: 20 },
  }),
);
