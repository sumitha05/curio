import { Image, type ImageSource } from "expo-image";
import { Camera, Images, X } from "lucide-react-native";
import { useState } from "react";
import { Modal, Pressable, View, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MAX_IMAGES, type Photo, pickPhotos, takePhoto } from "@/lib/photos";
import { makeStyles, useColor } from "@/lib/theme";
import { IconButton } from "./Screen";
import { Notice, Txt } from "./ui";

type Item = { key: string; source: ImageSource };

/** Photos in a row, with buttons to take one or choose from the gallery. */
export function Photos({ items, busy, onAdd, onRemove }: { items: Item[]; busy?: boolean; onAdd: (photos: Photo[]) => void; onRemove: (key: string) => void }) {
  const color = useColor();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const [problem, setProblem] = useState<string | null>(null);
  const [open, setOpen] = useState<Item | null>(null);
  const room = MAX_IMAGES - items.length;

  async function add(from: "camera" | "gallery") {
    setProblem(null);
    try {
      const photos = from === "camera" ? await takePhoto() : await pickPhotos(room);
      if (!photos) return setProblem("Curio isn’t allowed to use the camera. You can change that in your phone’s settings.");
      if (photos.length > 0) onAdd(photos.slice(0, room));
    } catch {
      setProblem(from === "camera" ? "The camera couldn’t be opened." : "Your photos couldn’t be opened.");
    }
  }

  return (
    <View style={{ gap: 10 }}>
      {items.length > 0 && (
        <View style={styles.grid}>
          {items.map((item, index) => (
            <View key={item.key}>
              <Pressable accessibilityRole="imagebutton" accessibilityLabel={`Open image ${index + 1}`} onPress={() => setOpen(item)}>
                <Image source={item.source} style={styles.photo} contentFit="cover" transition={150} />
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={`Remove image ${index + 1}`} disabled={busy} hitSlop={10} onPress={() => onRemove(item.key)} style={styles.remove}>
                <X color={color.onFill} size={16} />
              </Pressable>
            </View>
          ))}
        </View>
      )}
      {problem && <Notice alert>{problem}</Notice>}
      {room > 0 && (
        <View style={{ flexDirection: "row", gap: 10 }}>
          {([["camera", "Take photo", Camera], ["gallery", "Gallery", Images]] as const).map(([from, label, Icon]) => (
            <Pressable key={from} accessibilityRole="button" disabled={busy} onPress={() => add(from)} style={({ pressed }) => [styles.add, (pressed || busy) && { opacity: 0.6 }]}>
              <Icon color={color.accent} size={20} />
              <Txt bold size={14} tone="accent">{label}</Txt>
            </Pressable>
          ))}
        </View>
      )}
      <Modal visible={open !== null} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={() => setOpen(null)}>
        <View style={{ flex: 1, backgroundColor: "#000000f2", paddingTop: insets.top, paddingBottom: insets.bottom }}>
          <View style={{ alignItems: "flex-end", padding: 8 }}>
            <IconButton label="Close image" onPress={() => setOpen(null)}>
              <X color={color.onFill} size={26} />
            </IconButton>
          </View>
          {open && <Image source={open.source} style={{ flex: 1 }} contentFit="contain" />}
        </View>
      </Modal>
    </View>
  );
}

const useStyles = makeStyles((color) =>
  StyleSheet.create({
    grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
    photo: { width: 96, height: 96, borderRadius: 14, borderWidth: 1, borderColor: color.line, backgroundColor: color.raised },
    remove: { position: "absolute", top: 4, right: 4, width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: "#000000b3" },
    add: { flex: 1, minHeight: 52, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 14, borderWidth: 1, borderStyle: "dashed", borderColor: color.accent, backgroundColor: color.panel },
  }),
);
