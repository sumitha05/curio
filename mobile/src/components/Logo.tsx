import Svg, { Circle, Path } from "react-native-svg";

/** The Curio mark: a "C" of connected concepts, with one still to discover. */
export function Logo({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={(size * 90) / 96} height={size} viewBox="8 12 90 96" fill="none">
      <Path d="M76 25.2L41 23.6L20 60L41 96.4L86.1 94.4" stroke={color} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" />
      <Circle cx={41} cy={23.6} r={10} fill={color} />
      <Circle cx={20} cy={60} r={10} fill={color} />
      <Circle cx={41} cy={96.4} r={10} fill={color} />
      <Circle cx={86.1} cy={94.4} r={10} fill={color} />
      <Circle cx={86.1} cy={25.6} r={8} stroke={color} strokeWidth={6} />
    </Svg>
  );
}
