import { useEffect } from "react";
import { View } from "react-native";
import Animated, { Easing, type SharedValue, useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useColor } from "@/lib/theme";

const TAIL = 9;
const LAG = 0.045; // how far each dot of the tail is behind the one before

/** What was just saved, as a dot that flies from the + button into the brain with a tail of smaller dots. */
export function NewDot({ width, from, to, onLand }: { width: number; from: number; to: number; onLand: () => void }) {
  const along = useSharedValue(0);
  useEffect(() => {
    // It waits for the form to slide away first.
    along.value = withDelay(350, withTiming(1, { duration: 950, easing: Easing.inOut(Easing.cubic) }, (finished) => {
      if (finished) scheduleOnRN(onLand);
    }));
  }, [along, onLand]);
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, zIndex: 5 }}>
      {Array.from({ length: TAIL }, (_, i) => (
        <Dot key={i} place={i} along={along} start={{ x: width - 50, y: from }} end={{ x: width / 2, y: to }} />
      ))}
    </View>
  );
}

type Point = { x: number; y: number };

function Dot({ place, along, start, end }: { place: number; along: SharedValue<number>; start: Point; end: Point }) {
  const color = useColor();
  const size = 20 - place * 1.8;
  const moved = useAnimatedStyle(() => {
    const t = Math.min(1, Math.max(0, along.value * (1 + TAIL * LAG) - place * LAG));
    // A curve that first rises beside the brain, then turns into it.
    const side = { x: start.x + 10, y: end.y - 40 };
    const back = 1 - t;
    return {
      opacity: t <= 0 || t >= 1 ? 0 : (1 - place / TAIL) * Math.min(1, t * 8),
      transform: [
        { translateX: back * back * start.x + 2 * back * t * side.x + t * t * end.x - size / 2 },
        { translateY: back * back * start.y + 2 * back * t * side.y + t * t * end.y - size / 2 },
        { scale: 1 - t * 0.55 },
      ],
    };
  });
  return <Animated.View style={[{ position: "absolute", width: size, height: size, borderRadius: size / 2, backgroundColor: color.accent }, place === 0 && { boxShadow: `0 0 18px 4px ${color.accent}99` }, moved]} />;
}
