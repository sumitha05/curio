import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import { fromHsv, type Hsv } from "@/lib/color";
import { useColor } from "@/lib/theme";

const KNOB = 30;
const RAINBOW = [0, 60, 120, 180, 240, 300, 360].map((h) => fromHsv({ h: h % 360, s: 1, v: 1 })).join(", ");
const between = (value: number) => Math.min(1, Math.max(0, value));

/** Picks any colour: a field for how strong and how bright it is, and a bar for its hue. */
export function ColorPicker({ value, onChange }: { value: Hsv; onChange: (value: Hsv) => void }) {
  const pure = fromHsv({ h: value.h, s: 1, v: 1 });
  return (
    <View style={{ gap: 18 }}>
      <Pad label="Strength and brightness" says={`Strength ${Math.round(value.s * 100)}%, brightness ${Math.round(value.v * 100)}%`} height={190} x={value.s} y={1 - value.v} knob={fromHsv(value)} onMove={(x, y) => onChange({ ...value, s: x, v: 1 - y })} onStep={(step) => onChange({ ...value, v: between(value.v + step) })}>
        <View style={[StyleSheet.absoluteFill, { experimental_backgroundImage: `linear-gradient(to right, #ffffff, ${pure})` }]} />
        <View style={[StyleSheet.absoluteFill, { experimental_backgroundImage: "linear-gradient(to bottom, #00000000, #000000)" }]} />
      </Pad>
      <Pad label="Hue" says={`${Math.round(value.h)} degrees`} height={34} x={value.h / 360} knob={pure} onMove={(x) => onChange({ ...value, h: Math.min(359.9, x * 360) })} onStep={(step) => onChange({ ...value, h: (value.h + step * 200 + 360) % 360 })}>
        <View style={[StyleSheet.absoluteFill, { experimental_backgroundImage: `linear-gradient(to right, ${RAINBOW})` }]} />
      </Pad>
    </View>
  );
}

/** Something to slide over. Places are parts of its width and height. Without `y` it only goes sideways. */
function Pad({ label, says, height, x, y, knob, onMove, onStep, children }: { label: string; says: string; height: number; x: number; y?: number; knob: string; onMove: (x: number, y: number) => void; onStep: (step: number) => void; children: React.ReactNode }) {
  const color = useColor();
  const [width, setWidth] = useState(0);
  const go = (event: { x: number; y: number }) => width > 0 && onMove(between(event.x / width), between(event.y / height));
  const slide = usePanGesture({ minDistance: 0, runOnJS: true, onBegin: go, onUpdate: go });
  return (
    <GestureDetector gesture={slide}>
      <View
        collapsable={false}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ text: says }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={({ nativeEvent }) => onStep(nativeEvent.actionName === "increment" ? 0.05 : -0.05)}
        onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
        style={{ height }}
      >
        <View style={[StyleSheet.absoluteFill, { overflow: "hidden", borderRadius: y === undefined ? height / 2 : 22 }]}>{children}</View>
        {width > 0 && <View pointerEvents="none" style={{ position: "absolute", left: between(x) * (width - KNOB), top: y === undefined ? (height - KNOB) / 2 : between(y) * (height - KNOB), width: KNOB, height: KNOB, borderRadius: KNOB / 2, borderWidth: 3, borderColor: "#ffffff", backgroundColor: knob, boxShadow: `0 1px 5px ${color.ink === "#141922" ? "#00000066" : "#000000aa"}` }} />}
      </View>
    </GestureDetector>
  );
}
