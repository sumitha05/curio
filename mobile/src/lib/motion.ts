import { Easing } from "react-native-reanimated";

/** iOS's curve: quick to start, then a long, soft landing. The website and the native screens use the same one. */
export const IOS_CURVE = [0.32, 0.72, 0, 1] as const;
export const iosEasing = Easing.bezier(...IOS_CURVE);

/** How a highlight glides from one option to the next, in the bottom bar and in selectors. */
export const GLIDE = { duration: 420, easing: iosEasing };

/** Changing tabs: a whole screen has far to go, so it also sets off softly. */
export const TAB_GLIDE = { duration: 480, easing: Easing.bezier(0.42, 0.05, 0.1, 1) };

/** Something big that moves far and changes its size: it sets off gently too, so the eye can follow it. */
export const BIG_GLIDE = { duration: 1150, easing: Easing.bezier(0.5, 0, 0.15, 1) };

/** The spring iOS moves its sheets with: no bounce, and it keeps the speed of the finger that let go. */
export const iosSpring = { mass: 1, stiffness: 195, damping: 28 } as const;
