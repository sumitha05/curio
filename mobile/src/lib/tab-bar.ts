import { useSafeAreaInsets } from "react-native-safe-area-context";

// The tab bar floats over the screens, so they leave room for it at the bottom.
export const TAB_BAR_HEIGHT = 64;
export const tabBarBottom = (inset: number) => Math.max(inset, 8) + 6;

export function useTabBarSpace() {
  return tabBarBottom(useSafeAreaInsets().bottom) + TAB_BAR_HEIGHT + 16;
}
