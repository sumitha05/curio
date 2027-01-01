import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { api } from "./api";

const MAX_SIDE = 1600;
export const MAX_IMAGES = 12; // in one note

export type Photo = { uri: string; width: number; height: number };

const toPhotos = (result: ImagePicker.ImagePickerResult): Photo[] => (result.canceled ? [] : result.assets.map(({ uri, width, height }) => ({ uri, width, height })));

export async function pickPhotos(room: number) {
  return toPhotos(await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsMultipleSelection: room > 1, selectionLimit: room, orderedSelection: true, quality: 1 }));
}

/** Opens the camera, or returns null when the phone doesn't allow Curio to use it. */
export async function takePhoto() {
  const { granted } = await ImagePicker.requestCameraPermissionsAsync();
  return granted ? toPhotos(await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 1 })) : null;
}

const PORTRAIT = 512;

/** Chooses one photo from the gallery and lets you crop it to a square. */
export async function pickPortrait(): Promise<Photo | null> {
  return toPhotos(await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 1 }))[0] ?? null;
}

/** Makes a photo your picture: its middle, as a small square. */
export async function uploadPortrait({ uri, width, height }: Photo) {
  const side = Math.min(width, height);
  const image = await ImageManipulator.manipulate(uri)
    .crop({ originX: Math.floor((width - side) / 2), originY: Math.floor((height - side) / 2), width: side, height: side })
    .resize({ width: PORTRAIT, height: PORTRAIT })
    .renderAsync();
  const { base64 } = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
  await api("/me/photo", "POST", { base64 });
}

/** Shrinks a photo to a JPEG, which also drops details like where it was taken, and adds it to a note. Without one, it gets an entry of its own on the timeline, or is only the picture at the top with `asCover`. */
export async function uploadPhoto(conceptId: string, { uri, width, height }: Photo, noteId: string | null, asCover = false) {
  const context = ImageManipulator.manipulate(uri);
  if (Math.max(width, height) > MAX_SIDE) context.resize(width >= height ? { width: MAX_SIDE, height: null } : { width: null, height: MAX_SIDE });
  const image = await context.renderAsync();
  const { base64 } = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.75, base64: true });
  await api(`/concepts/${conceptId}/images`, "POST", { base64, noteId: noteId ?? "", cover: asCover });
}
