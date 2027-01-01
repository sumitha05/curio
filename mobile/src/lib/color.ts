// Colours that someone picks themselves, as hue (0 to 360), saturation and brightness (both 0 to 1).

export type Hsv = { h: number; s: number; v: number };
export const isHex = (value: string) => /^#[0-9a-f]{6}$/i.test(value);

const parts = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);
const toHex = (values: number[]) => `#${values.map((value) => Math.round(Math.min(1, Math.max(0, value)) * 255).toString(16).padStart(2, "0")).join("")}`;

export function toHsv(hex: string): Hsv {
  const [r, g, b] = parts(hex);
  const v = Math.max(r, g, b);
  const range = v - Math.min(r, g, b);
  const h = range === 0 ? 0 : v === r ? ((g - b) / range + 6) % 6 : v === g ? (b - r) / range + 2 : (r - g) / range + 4;
  return { h: h * 60, s: v === 0 ? 0 : range / v, v };
}

export function fromHsv({ h, s, v }: Hsv) {
  const at = (n: number) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return toHex([at(5), at(3), at(1)]);
}

function light(hex: string) {
  const [r, g, b] = parts(hex).map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** How well two colours can be told apart, from 1 (not at all) to 21. */
export function contrast(a: string, b: string) {
  const [x, y] = [light(a), light(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** Black or white, whichever reads better on a colour. */
export const inkOn = (back: string) => (contrast(back, "#ffffff") >= 3.5 ? "#ffffff" : "#0d1017");

/** How to show a colour on a page. The colour itself never changes, but when it is hard to see there, `glow` is a clearer shade of it,
 * and `lift` says how much of that glow it needs, from 0 to 1. */
export function shine(hex: string, page: string) {
  const lift = Math.min(1, Math.max(0, (3.2 - contrast(hex, page)) / 1.8));
  if (lift === 0) return { glow: hex, lift };
  const darker = light(page) > 0.3;
  const now = toHsv(hex);
  // It stays the same hue: darker on a light page, and on a dark one brighter first, then paler.
  while (contrast(fromHsv(now), page) < 5 && (darker ? now.v > 0 : now.v < 1 || now.s > 0)) {
    if (darker) now.v = Math.max(0, now.v - 0.05);
    else if (now.v < 1) now.v = Math.min(1, now.v + 0.05);
    else now.s = Math.max(0, now.s - 0.05);
  }
  return { glow: fromHsv(now), lift };
}

/** Colours to start from when picking one for a brain. Any other works too. */
export const BRAIN_COLORS = [
  { hex: "#9b6bff", name: "Violet" },
  { hex: "#ff5c93", name: "Rose" },
  { hex: "#ffb02e", name: "Amber" },
  { hex: "#3fc46b", name: "Green" },
  { hex: "#22b8c4", name: "Teal" },
] as const;
