import { Image } from "expo-image";
import { type ReactNode, useState } from "react";
import { Pressable, View } from "react-native";
import { api, avatarSource, type Person } from "@/lib/api";
import { DOT_SET } from "@/lib/halftone";
import { isHex, shine } from "@/lib/color";
import { useColor } from "@/lib/theme";
import { done } from "@/lib/touch";
import { useAction } from "@/lib/use-action";
import { BottomSheet } from "./BottomSheet";
import { DotArt } from "./Dots";
import { Button, Notice, Title, Txt } from "./ui";

/** Someone's picture: their photo, the dots they chose, or ones made from their handle. It has a ring in the colour they picked for their brain. `preview` is a photo on this phone that is not saved yet. */
export function Avatar({ person, size: whole, preview }: { person: Pick<Person, "handle" | "avatar"> & { color?: string | null }; size: number; preview?: string }) {
  const color = useColor();
  const ring = person.color && isHex(person.color) ? person.color : null;
  const line = Math.max(2, Math.round(whole / 24));
  const size = ring ? whole - 4 * line : whole; // the ring, and as much space inside it
  const photo = preview ? { uri: preview } : avatarSource(person.avatar);
  const chosen = DOT_SET.find(({ id }) => id === person.avatar);
  const picture = (
    <View style={{ width: size, height: size, overflow: "hidden", borderRadius: size / 2, backgroundColor: color.tint }}>
      {photo ? <Image source={photo} contentFit="cover" transition={120} style={{ width: size, height: size }} /> : <DotArt words={chosen?.words ?? (person.handle || "someone")} form={chosen?.form} width={size} height={size} gap={Math.max(5, size / 11)} color={color.accent} />}
    </View>
  );
  if (!ring) return picture;
  const { glow, lift } = shine(ring, color.bg);
  return <View style={{ width: whole, height: whole, alignItems: "center", justifyContent: "center", borderRadius: whole / 2, borderWidth: line, borderColor: ring, boxShadow: lift > 0 ? `0 0 ${3 * line}px ${line / 2}px ${glow}` : undefined }}>{picture}</View>;
}

/** What someone is called. */
export function Name({ person, size = 16 }: { person: Pick<Person, "name">; size?: number }) {
  return <Txt bold size={size} numberOfLines={1} style={{ flexShrink: 1 }}>{person.name || "Someone"}</Txt>;
}

/** A line that opens something: an icon, what it is, and what to know about it. */
export function Row({ icon, title, hint, end, onPress }: { icon: ReactNode; title: string; hint?: string; end?: ReactNode; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityHint={hint} onPress={onPress} style={({ pressed }) => ({ minHeight: 60, flexDirection: "row", alignItems: "center", gap: 16, opacity: pressed ? 0.6 : 1 })}>
      {icon}
      <View style={{ flex: 1 }}>
        <Txt bold size={16}>{title}</Txt>
        {hint ? <Txt size={13} tone="muted" numberOfLines={2}>{hint}</Txt> : null}
      </View>
      {end}
    </Pressable>
  );
}

const REASONS = [
  { value: "spam", label: "Spam or advertising" },
  { value: "abuse", label: "Hurtful or threatening" },
  { value: "harmful", label: "Dangerous or illegal" },
  { value: "copied", label: "Copied from someone else" },
  { value: "other", label: "Something else" },
];

export type Reported = { kind: "person" | "topic" | "comment" | "post"; target: string };

/** Asks what is wrong with something, and sends it to be looked at. */
export function ReportSheet({ about, onClose }: { about: Reported | null; onClose: () => void }) {
  const [sent, setSent] = useState(false);
  const { busy, error, run } = useAction();
  const close = () => {
    setSent(false);
    onClose();
  };
  async function send(reason: string) {
    if (!about || !(await run(() => api("/reports", "POST", { ...about, reason })))) return;
    done();
    setSent(true);
  }
  return (
    <BottomSheet open={about !== null} label="Report" onClose={close}>
      <View style={{ gap: 4 }}>
        <Title size={30}>{sent ? "Report sent" : "What’s wrong?"}</Title>
        <Txt tone="soft">{sent ? "Thank you. You can also block someone from their profile, and then you don’t see each other any more." : "They won’t know that you reported this."}</Txt>
      </View>
      {error && <Notice alert>{error}</Notice>}
      {sent ? <Button look="primary" title="Done" onPress={close} /> : <View style={{ gap: 8 }}>{REASONS.map(({ value, label }) => <Button key={value} title={label} disabled={busy} onPress={() => send(value)} />)}</View>}
    </BottomSheet>
  );
}
