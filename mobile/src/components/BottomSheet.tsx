import { type ReactNode, useEffect, useState } from "react";
import { BackHandler, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { iosSpring } from "@/lib/motion";
import { makeStyles } from "@/lib/theme";

/** A few things to choose from, in a sheet over the page that stays as it was. It goes next to the screen, not inside what scrolls.
 * Pulling it down, tapping beside it or going back closes it. */
export function BottomSheet({ open, label, onClose, children }: { open: boolean; label: string; onClose: () => void; children: ReactNode }) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { height: screen } = useWindowDimensions();
  const [shown, setShown] = useState(open); // stays while it slides away
  if (open && !shown) setShown(true);
  const height = useSharedValue(0);
  const offset = useSharedValue(screen);

  useEffect(() => {
    if (!shown) return;
    if (open) {
      if (height.value > 0) offset.value = withSpring(0, iosSpring);
      return;
    }
    offset.value = withSpring(height.value, iosSpring, (finished) => {
      if (!finished) return;
      height.value = 0;
      offset.value = screen;
      scheduleOnRN(setShown, false);
    });
  }, [open, shown, height, offset, screen]);

  useEffect(() => {
    if (!open) return;
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      onClose();
      return true;
    });
    return () => back.remove();
  }, [open, onClose]);

  const drag = usePanGesture({
    activeOffsetY: [-8, 8],
    onUpdate: (event) => {
      "worklet";
      offset.value = Math.max(0, offset.value + event.changeY);
    },
    onDeactivate: (event) => {
      "worklet";
      const closes = offset.value + event.velocityY * 0.2 > height.value * 0.45;
      if (closes) scheduleOnRN(onClose);
      else offset.value = withSpring(0, { ...iosSpring, velocity: event.velocityY });
    },
  });
  const moved = useAnimatedStyle(() => ({ transform: [{ translateY: offset.value }] }));
  const shade = useAnimatedStyle(() => ({ opacity: height.value > 0 ? interpolate(offset.value, [0, height.value], [1, 0], "clamp") : 0 }));

  if (!shown) return null;
  return (
    <View pointerEvents={open ? "auto" : "none"} style={[StyleSheet.absoluteFill, { zIndex: 10 }]} accessibilityViewIsModal>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: "#00000080" }, shade]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" style={{ flex: 1 }} onPress={onClose} />
      </Animated.View>
      <GestureDetector gesture={drag}>
        <Animated.View
          accessibilityLabel={label}
          onLayout={({ nativeEvent: { layout } }) => {
            const first = height.value === 0;
            height.value = layout.height;
            if (first) offset.value = layout.height;
            if (open) offset.value = withSpring(0, iosSpring);
          }}
          style={[styles.sheet, { paddingBottom: insets.bottom + 20 }, moved]}
        >
          <View style={styles.handle} />
          {children}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const useStyles = makeStyles((color) =>
  StyleSheet.create({
    sheet: { position: "absolute", left: 0, right: 0, bottom: 0, gap: 18, paddingHorizontal: 20, paddingTop: 10, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: color.panel },
    handle: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, backgroundColor: color.line },
  }),
);
