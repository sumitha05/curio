import { Easing } from "react-native-reanimated";

/** iOS's curve: quick to start, then a long, soft landing. The website and the native screens use the same one. */
export const IOS_CURVE = [0.32, 0.72, 0, 1] as const;
export const iosEasing = Easing.bezier(...IOS_CURVE);
