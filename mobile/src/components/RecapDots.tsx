import Svg, { Circle } from "react-native-svg";
import { daysBefore, isYear } from "@/lib/recap";

/** How high the dots are at a width. */
export const recapDotsHeight = (period: string, parts: number[], width: number, rows = 9) => (isYear(period) ? (rows * width) / 12 : (Math.ceil((daysBefore(period) + parts.length) / 7) * width * 0.82) / 7);

/** When things were added: a calendar of the month, or a column for each month of the year. More makes a dot bigger, or a column higher. */
export function RecapDots({ period, parts, width, color, rows = 9 }: { period: string; parts: number[]; width: number; color: string; rows?: number }) {
  const most = Math.max(1, ...parts);
  if (isYear(period)) {
    const gap = width / 12;
    return (
      <Svg width={width} height={rows * gap}>
        {parts.flatMap((count, month) => {
          const high = count === 0 ? 0 : Math.max(1, Math.round((count / most) * rows));
          return Array.from({ length: rows }, (_, row) => <Circle key={`${month}-${row}`} cx={(month + 0.5) * gap} cy={(rows - row - 0.5) * gap} r={gap * (row < high ? 0.4 : 0.1)} fill={color} opacity={row < high ? 1 : 0.35} />);
        })}
      </Svg>
    );
  }
  const gap = width / 7;
  const before = daysBefore(period);
  return (
    <Svg width={width} height={Math.ceil((before + parts.length) / 7) * gap * 0.82}>
      {parts.map((count, day) => {
        const at = before + day;
        return <Circle key={day} cx={((at % 7) + 0.5) * gap} cy={(Math.floor(at / 7) + 0.5) * gap * 0.82} r={gap * (count === 0 ? 0.07 : 0.17 + 0.22 * Math.sqrt(count / most))} fill={color} opacity={count === 0 ? 0.35 : 1} />;
      })}
    </Svg>
  );
}
