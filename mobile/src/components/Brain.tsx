import { type ExpoWebGLRenderingContext, GLView } from "expo-gl";
import { useIsFocused } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Platform, View } from "react-native";
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from "react-native-gesture-handler";
import { type SharedValue, useReducedMotion } from "react-native-reanimated";
import { createBrain } from "@/lib/brain-3d";
import { isHex, shine } from "@/lib/color";
import type { Pose } from "@/lib/orbit";
import { useColor, useTheme } from "@/lib/theme";
import { tap } from "@/lib/touch";

/** The brain at the centre of the Brain page. It turns by itself or by dragging, and tapping one of its dots calls `onTap`.
 * It keeps `pose` up to date, so the topics can turn with it. While `facing` something it holds still.
 * `tint` is a colour someone picked for it, and `night` is a dark page it is on in both themes.
 * It lights up when `landed` changes, which is when something new reaches it.
 * The website shows the same one (src/components/Brain.tsx). */
export function Brain({ width, height, onTap, pose, facing, landed, tint, night, label = "Open a random Master topic" }: { width: number; height: number; onTap: () => void; pose: SharedValue<Pose>; facing: { angle: number } | null; landed?: number; tint?: string | null; night?: string; label?: string }) {
  const color = useColor();
  // Turned far enough, the brain is as high as it is wide. It is drawn past its place then, so nothing is cut off.
  const drawn = Math.max(height, Math.ceil(width * 1.02));
  const over = (drawn - height) / 2;
  const dark = useTheme().scheme === "dark" || night !== undefined;
  const page = night ?? color.bg;
  const still = useReducedMotion();
  const turning = !still && !facing;
  const visible = useIsFocused(); // it rests while another tab or screen is in front
  const [view, setView] = useState<{ gl: ExpoWebGLRenderingContext; brain: ReturnType<typeof createBrain> } | null>(null);
  const wake = useRef(() => {});

  useEffect(() => {
    if (!view || !visible) return;
    const colors = tint && isHex(tint) ? { page, dots: tint, dark, ...shine(tint, page) } : { page, dots: dark ? color.onFill : color.fill, glow: night ? "#a3b4ff" : color.accent, dark };
    let frame = 0;
    let last = 0;
    let restUntil = 0;
    const show = (now: number) => {
      if (performance.now() < restUntil) {
        frame = requestAnimationFrame(show);
        return;
      }
      const more = view.brain.step(last ? now - last : 16, turning);
      last = more ? now : 0;
      view.brain.draw(colors);
      pose.set(view.brain.pose());
      view.gl.endFrameEXP();
      // An iPhone draws on its own time. Asking it something waits for that, so unfinished pictures can't pile up and freeze the app.
      // If that takes long, it rests as long again, so taps are still answered quickly.
      if (Platform.OS === "ios") {
        const asked = performance.now();
        view.gl.getError();
        const done = performance.now();
        restUntil = done - asked > 20 ? done + (done - asked) : 0;
      }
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
  }, [view, visible, turning, dark, night, page, color, pose, tint]);

  useEffect(() => {
    if (facing) view?.brain.face(facing.angle, still);
    wake.current();
  }, [facing, view, still]);

  useEffect(() => {
    if (!landed || !view) return;
    view.brain.touch(0.5, 0.42);
    wake.current();
  }, [landed, view]);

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
  const press = useTapGesture({
    runOnJS: true,
    onActivate: (event) => {
      if (!view?.brain.touch(event.x / width, (event.y + over) / drawn)) return;
      wake.current();
      tap();
      onTap();
    },
  });
  const gesture = useExclusiveGestures(drag, press);

  return (
    <GestureDetector gesture={gesture}>
      <View
        collapsable={false}
        accessible
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityActions={[{ name: "activate" }]}
        onAccessibilityAction={onTap}
        style={{ width, height }}
      >
        {/* The dots have soft edges of their own, so an iPhone needn't smooth them again. */}
        <GLView pointerEvents="none" msaaSamples={0} style={{ position: "absolute", left: 0, top: -over, width, height: drawn }} onContextCreate={(gl) => setView({ gl, brain: createBrain(gl) })} />
      </View>
    </GestureDetector>
  );
}
