import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Pencil, Share2 } from "lucide-react-native";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { type Entry, imageSource } from "@/lib/api";
import { byDay, timeLabel } from "@/lib/dates";
import { makeStyles, useColor } from "@/lib/theme";
import { ImageViewer } from "./Photos";
import { RichText } from "./RichText";
import { Txt } from "./ui";

/** What was written about a topic, day by day. Without `conceptId` it is only for reading, and `sharedId` is then the topic it is from in someone else's brain. */
export function Timeline({ conceptId, sharedId, title = "", entries }: { conceptId?: string; sharedId?: string; title?: string; entries: Entry[] }) {
  const color = useColor();
  const styles = useStyles();
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null);
  const write = (note: string) => conceptId && router.push({ pathname: "/note", params: { concept: conceptId, title, note } });
  return (
    <View style={{ gap: 18 }}>
      {byDay(entries).map(({ day, entries }) => (
        <View key={day}>
          <Txt bold accessibilityRole="header" style={{ paddingBottom: 8 }}>{day}</Txt>
          {entries.map((entry) => (
            <View key={entry.id} style={styles.entry}>
              <View style={styles.dot} />
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <Txt size={13} tone="muted" style={{ flex: 1 }}>{timeLabel(entry.at)}</Txt>
                {(conceptId || sharedId) && (
                  <Pressable accessibilityRole="button" accessibilityLabel={`Share note from ${day}, ${timeLabel(entry.at)}`} hitSlop={6} onPress={() => router.push({ pathname: "/note-card", params: { concept: conceptId ?? sharedId!, note: entry.id, ...(sharedId && { shared: "1" }) } })} style={styles.edit}>
                    <Share2 color={color.muted} size={16} />
                  </Pressable>
                )}
                {conceptId && (
                  <Pressable accessibilityRole="button" accessibilityLabel={`Edit note from ${day}, ${timeLabel(entry.at)}`} hitSlop={6} onPress={() => write(entry.id)} style={styles.edit}>
                    <Pencil color={color.muted} size={16} />
                  </Pressable>
                )}
              </View>
              {entry.html !== "" && <RichText html={entry.html} />}
              {entry.images.length > 0 && (
                <ScrollView horizontal={entry.images.length > 1} scrollEnabled={entry.images.length > 1} showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {entry.images.map((id, index) => (
                    <Pressable key={id} accessibilityRole="imagebutton" accessibilityLabel={`Open image ${index + 1}`} onPress={() => setOpen(id)}>
                      <Image source={imageSource(id)} style={entry.images.length > 1 ? styles.pictures : styles.picture} contentFit="cover" transition={150} />
                    </Pressable>
                  ))}
                </ScrollView>
              )}
            </View>
          ))}
        </View>
      ))}
      <ImageViewer source={open ? imageSource(open) : null} onClose={() => setOpen(null)} />
    </View>
  );
}

const useStyles = makeStyles((color) =>
  StyleSheet.create({
    entry: { gap: 8, marginLeft: 4, borderLeftWidth: 1, borderLeftColor: color.line, paddingLeft: 18, paddingBottom: 18 },
    dot: { position: "absolute", left: -5, top: 12, width: 9, height: 9, borderRadius: 5, backgroundColor: color.accent },
    edit: { width: 40, height: 32, alignItems: "center", justifyContent: "center" },
    picture: { width: "100%", aspectRatio: 4 / 3, borderRadius: 14, backgroundColor: color.raised },
    pictures: { width: 150, height: 150, borderRadius: 14, backgroundColor: color.raised },
  }),
);
