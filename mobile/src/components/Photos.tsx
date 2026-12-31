import { Image, type ImageSource } from "expo-image";
import { Camera, Images, X } from "lucide-react-native";
import { type ReactNode, useState } from "react";
import { Modal, Pressable, View, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MAX_IMAGES, type Photo, pickPhotos, takePhoto } from "@/lib/photos";
import { makeStyles, useColor } from "@/lib/theme";
import { IconButton } from "./Screen";
import { Notice } from "./ui";

type Item = { key: string; source: ImageSource };

/** Takes photos or chooses them from the gallery, and keeps what went wrong. */
export function usePhotoPicker(room: number, onAdd: (photos: Photo[]) => void) {
  const [problem, setProblem] = useState<string | null>(null);
  async function add(from: "camera" | "gallery") {
    if (room <= 0) return setProblem(`A note can have up to ${MAX_IMAGES} images.`);
    setProblem(null);
    try {
      const photos = from === "camera" ? await takePhoto() : await pickPhotos(room);
      if (!photos) return setProblem("Curio isn’t allowed to use the camera. You can change that in your phone’s settings.");
      if (photos.length > 0) onAdd(photos.slice(0, room));
    } catch {
      setProblem(from === "camera" ? "The camera couldn’t be opened." : "Your photos couldn’t be opened.");
    }
  }
  return { problem, add };
}

export const PHOTO_BUTTONS = [
  { from: "camera", label: "Take photo", Icon: Camera },
  { from: "gallery", label: "Gallery", Icon: Images },
] as const;

/** Small pictures that open when tapped and can be taken out. */
export function PhotoGrid({ items, busy, onRemove }: { items: Item[]; busy?: boolean; onRemove: (key: string) => void }) {
  const color = useColor();
  const styles = useStyles();
  const [open, setOpen] = useState<Item | null>(null);
  return (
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
      <ImageViewer source={open?.source ?? null} onClose={() => setOpen(null)} />
    </View>
  );
}

/** Photos with a row of icons to add more. `children` go at the end of that row. */
export function Photos({ items, busy, onAdd, onRemove, children }: { items: Item[]; busy?: boolean; onAdd: (photos: Photo[]) => void; onRemove: (key: string) => void; children?: ReactNode }) {
  const color = useColor();
  const { problem, add } = usePhotoPicker(MAX_IMAGES - items.length, onAdd);
  return (
    <View style={{ gap: 10 }}>
      {items.length > 0 && <PhotoGrid items={items} busy={busy} onRemove={onRemove} />}
      {problem && <Notice alert>{problem}</Notice>}
      <View style={{ flexDirection: "row" }}>
        {PHOTO_BUTTONS.map(({ from, label, Icon }) => (
          <IconButton key={from} label={label} onPress={() => !busy && add(from)}>
            <Icon color={color.accent} size={22} />
          </IconButton>
        ))}
        {children}
      </View>
    </View>
  );
}

/** One picture, filling the screen. */
export function ImageViewer({ source, onClose }: { source: ImageSource | null; onClose: () => void }) {
  const color = useColor();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={source !== null} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: "#000000f2", paddingTop: insets.top, paddingBottom: insets.bottom }}>
        <View style={{ alignItems: "flex-end", padding: 8 }}>
          <IconButton label="Close image" onPress={onClose}>
            <X color={color.onFill} size={26} />
          </IconButton>
        </View>
        {source && <Image source={source} style={{ flex: 1 }} contentFit="contain" />}
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((color) =>
  StyleSheet.create({
    grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
    photo: { width: 96, height: 96, borderRadius: 14, backgroundColor: color.raised },
    remove: { position: "absolute", top: 4, right: 4, width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: "#000000b3" },
  }),
);
