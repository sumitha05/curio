import { Image, type ImageSource } from "expo-image";
import { Camera, ImagePlus, Images, X } from "lucide-react-native";
import { type ReactNode, useRef, useState } from "react";
import { Keyboard, Modal, Platform, Pressable, StyleSheet, View } from "react-native";
import Animated, { SlideInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MAX_IMAGES, type Photo, pickPhotos, takePhoto } from "@/lib/photos";
import { makeStyles, useColor } from "@/lib/theme";
import { IconButton } from "./Screen";
import { Notice, Txt } from "./ui";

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

/** One button for images. It asks whether to take a photo or choose from the gallery. `children` draws the button. */
export function AddImages({ onPick, children }: { onPick: (from: "camera" | "gallery") => void; children: (ask: () => void) => ReactNode }) {
  const color = useColor();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const [asking, setAsking] = useState(false);
  const picked = useRef<"camera" | "gallery" | null>(null);
  function pick(from: "camera" | "gallery") {
    setAsking(false);
    // An iPhone can only open the camera once this has gone away.
    if (Platform.OS === "ios") picked.current = from;
    else onPick(from);
  }
  function gone() {
    if (picked.current) onPick(picked.current);
    picked.current = null;
  }
  return (
    <>
      {children(() => {
        Keyboard.dismiss();
        setAsking(true);
      })}
      <Modal visible={asking} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={() => setAsking(false)} onDismiss={gone}>
        <Pressable accessibilityRole="button" accessibilityLabel="Cancel" onPress={() => setAsking(false)} style={[StyleSheet.absoluteFill, { backgroundColor: "#00000099" }]} />
        <Animated.View entering={SlideInDown.duration(260)} style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <Txt size={18} style={{ paddingHorizontal: 8, paddingBottom: 6 }}>Add an image</Txt>
          {PHOTO_BUTTONS.map(({ from, label, Icon }) => (
            <Pressable key={from} accessibilityRole="button" accessibilityLabel={label} onPress={() => pick(from)} style={({ pressed }) => [styles.choice, pressed && { backgroundColor: color.tint }]}>
              <Icon color={color.accent} size={22} />
              <Txt size={16}>{label}</Txt>
            </Pressable>
          ))}
        </Animated.View>
      </Modal>
    </>
  );
}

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
        <AddImages onPick={add}>
          {(ask) => (
            <IconButton label="Add an image" onPress={() => !busy && ask()}>
              <ImagePlus color={color.accent} size={22} />
            </IconButton>
          )}
        </AddImages>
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
    sheet: { position: "absolute", left: 0, right: 0, bottom: 0, gap: 8, paddingTop: 20, paddingHorizontal: 16, backgroundColor: color.bar, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
    choice: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 18, borderRadius: 18, backgroundColor: color.raised },
    grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
    photo: { width: 96, height: 96, borderRadius: 14, backgroundColor: color.raised },
    remove: { position: "absolute", top: 4, right: 4, width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: "#000000b3" },
  }),
);
