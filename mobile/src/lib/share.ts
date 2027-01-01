import * as Sharing from "expo-sharing";
import type { RefObject } from "react";
import { type ViewInstance, Share } from "react-native";
import { captureRef } from "react-native-view-shot";
import { SITE } from "./api";

/** Opens the phone's share menu with a link that anyone can open. */
export const shareLink = (title: string, path: string) => Share.share({ message: `${title}\n${SITE}${path}` }).catch(() => {});

/** Opens the phone's share menu with a picture of something on the screen, 1080 dots wide. */
export async function sharePicture(card: RefObject<ViewInstance | null>, width: number, height: number) {
  const uri = await captureRef(card, { format: "png", width: 1080, height: Math.round((1080 * height) / width), fileName: "curio-" });
  await Sharing.shareAsync(uri.startsWith("file:") ? uri : `file://${uri}`, { mimeType: "image/png", UTI: "public.png", dialogTitle: "Share from Curio" });
}
