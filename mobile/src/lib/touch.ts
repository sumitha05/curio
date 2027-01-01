import { AndroidHaptics, impactAsync, ImpactFeedbackStyle, NotificationFeedbackType, notificationAsync, performAndroidHapticsAsync, selectionAsync } from "expo-haptics";
import { Platform } from "react-native";

// Light vibrations. Android's own kinds need no permission and follow the phone's vibration setting.
const android = Platform.OS === "android";
const quietly = (feel: Promise<void>) => void feel.catch(() => {}); // not every phone can

/** A press of a button or a card. */
export const tap = () => quietly(android ? performAndroidHapticsAsync(AndroidHaptics.Virtual_Key) : impactAsync(ImpactFeedbackStyle.Light));
/** Moving between options or tabs. */
export const tick = () => quietly(android ? performAndroidHapticsAsync(AndroidHaptics.Clock_Tick) : selectionAsync());
/** Something was saved or finished. */
export const done = () => quietly(android ? performAndroidHapticsAsync(AndroidHaptics.Confirm) : notificationAsync(NotificationFeedbackType.Success));
