import { type ExpoWebGLRenderingContext, GLView } from "expo-gl";
import { useIsFocused } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from "react-native-gesture-handler";
import { type SharedValue, useReducedMotion } from "react-native-reanimated";
import { createBrain } from "@/lib/brain-3d";
import type { Pose } from "@/lib/orbit";
import { useColor, useTheme } from "@/lib/theme";

/** The brain at the centre of the Brain page. It turns by itself or by dragging, and tapping one of its dots calls `onTap`.
 * It keeps `pose` up to date, so the topics can turn with it. While `facing` something it holds still.
 * The website shows the same one (src/components/Brain.tsx). */
export function Brain({ width, height, onTap, pose, facing }: { width: number; height: number; onTap: () => void; pose: SharedValue<Pose>; facing: { angle: number } | null }) {
  const color = useColor();
  const dark = useTheme().scheme === "dark";
  const still = useReducedMotion();
  const turning = !still && !facing;
  const visible = useIsFocused(); // it rests while another tab or screen is in front
  const [view, setView] = useState<{ gl: ExpoWebGLRenderingContext; brain: ReturnType<typeof createBrain> } | null>(null);
  const wake = useRef(() => {});

  useEffect(() => {
    if (!view || !visible) return;
    const colors = { page: color.bg, dots: dark ? color.onFill : color.fill, glow: color.accent, dark };
    let frame = 0;
    let last = 0;
    const show = (now: number) => {
      const more = view.brain.step(last ? now - last : 16, turning);
      last = more ? now : 0;
      view.brain.draw(colors);
      pose.set(view.brain.pose());
      view.gl.endFrameEXP();
      frame = more ? requestAnimationFrame(show) : 0;
    };
    wake.current = () => {
      frame ||= requestAnimationFrame(show);
    };
    wake.current();
    return () => {
      cancelAnimationFrame(frame);
      wake.current = () => {};
    };
  }, [view, visible, turning, dark, color, pose]);

  useEffect(() => {
    if (facing) view?.brain.face(facing.angle, still);
    wake.current();
  }, [facing, view, still]);

  const drag = usePanGesture({
    minDistance: 3, // less than the map needs, so a drag that starts here turns the brain instead
    maxPointers: 1,
    runOnJS: true,
    onActivate: () => {
      view?.brain.hold();
      wake.current();
    },
    onUpdate: (event) => view?.brain.drag(event.changeX / width, event.changeY / width),
    onFinalize: () => view?.brain.release(),
  });
  const tap = useTapGesture({
    runOnJS: true,
    onActivate: (event) => {
      if (!view?.brain.touch(event.x / width, event.y / height)) return;
      wake.current();
      onTap();
    },
  });
  const gesture = useExclusiveGestures(drag, tap);

  return (
    <GestureDetector gesture={gesture}>
      <View
        collapsable={false}
        accessible
        accessibilityRole="button"
        accessibilityLabel="Open a random Master topic"
        accessibilityActions={[{ name: "activate" }]}
        onAccessibilityAction={onTap}
        style={{ width, height }}
      >
        <GLView pointerEvents="none" style={{ flex: 1 }} onContextCreate={(gl) => setView({ gl, brain: createBrain(gl) })} />
      </View>
    </GestureDetector>
  );
}
