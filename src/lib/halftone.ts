// Pictures made of dots, like the brain: a grid of dots that are bigger where a pattern is stronger.
// The same words always give the same picture, so a topic keeps its own.

export type Form = "ripple" | "folds" | "orb" | "spiral" | "dunes" | "hole" | "star" | "weave" | "burst" | "rings";
const FORMS: Form[] = ["ripple", "folds", "orb", "spiral", "dunes"];

/** Patterns to choose from for the top of a topic. Their ids are saved, so they must stay. */
export const DOT_SET: { id: string; name: string; form: Form; words: string }[] = [
  { id: "ripple", name: "Ripple", form: "ripple", words: "a" },
  { id: "star", name: "Star", form: "star", words: "b" },
  { id: "spiral", name: "Spiral", form: "spiral", words: "c" },
  { id: "moon", name: "Moon", form: "orb", words: "d" },
  { id: "weave", name: "Weave", form: "weave", words: "e" },
  { id: "dunes", name: "Dunes", form: "dunes", words: "f" },
  { id: "burst", name: "Burst", form: "burst", words: "g" },
  { id: "folds", name: "Folds", form: "folds", words: "h" },
  { id: "whirl", name: "Whirlpool", form: "hole", words: "i" },
  { id: "rings", name: "Two rings", form: "rings", words: "j" },
  { id: "sun", name: "Sun", form: "orb", words: "sun" },
  { id: "galaxy", name: "Galaxy", form: "spiral", words: "galaxy" },
  { id: "marble", name: "Marble", form: "folds", words: "marble-3" },
  { id: "echo", name: "Echo", form: "ripple", words: "echo" },
];

/** Numbers from 0 to 1 that only depend on the words. */
function numbers(words: string) {
  let state = 2166136261;
  for (const letter of words) state = Math.imul(state ^ letter.charCodeAt(0), 16777619);
  return () => {
    state = Math.imul(state ^ (state >>> 15), 2246822519) + 1;
    return ((state ^ (state >>> 13)) >>> 0) / 4294967296;
  };
}

/** How strong the pattern is at a point, from 0 to 1. Points go from -1 to 1 across the shorter side. */
function pattern(form: Form, next: () => number): (x: number, y: number) => number {
  const phase = next() * Math.PI * 2;
  const cx = (next() - 0.5) * 1.1;
  const cy = (next() - 0.5) * 0.9;
  const pace = 0.85 + next() * 0.4;
  const wave = (value: number) => 0.5 + 0.5 * Math.cos(value);
  switch (form) {
    case "ripple":
      return (x, y) => {
        const d = Math.hypot(x - cx, y - cy);
        return wave(d * 9 * pace - phase) * Math.exp(-d * 0.55);
      };
    case "folds":
      return (x, y) => wave(x * 4.2 * pace + 1.9 * Math.sin(y * 2.8 + phase) + 0.9 * Math.sin(x * 3.1 - y * 4)) * 0.95;
    case "orb":
      return (x, y) => {
        const d = Math.hypot(x - cx * 0.6, y - cy * 0.6) / 0.82;
        if (d >= 1) return 0.14;
        const depth = Math.sqrt(1 - d * d);
        return Math.min(1, Math.max(0.1, 0.15 + 0.95 * (((x - cx * 0.6) * Math.cos(phase) + (y - cy * 0.6) * Math.sin(phase)) * 0.6 + depth * 0.7)));
      };
    case "spiral":
      return (x, y) => {
        const d = Math.hypot(x - cx * 0.5, y - cy * 0.5);
        return wave(2 * Math.atan2(y - cy * 0.5, x - cx * 0.5) + d * 7 * pace + phase) * Math.exp(-d * 0.5);
      };
    case "dunes":
      return (x, y) => wave(y * 6 * pace + 1.5 * Math.sin(x * 2 + phase)) * (0.45 + 0.4 * y);
    case "star":
      return (x, y) => {
        const d = Math.hypot(x, y);
        const edge = 0.68 + 0.26 * Math.cos(5 * Math.atan2(y, x) + phase);
        return d < 0.16 ? 1 : d < edge ? 0.3 + 0.75 * (1 - d / edge) ** 0.6 : 0.12 * Math.exp(-(d - edge));
      };
    case "weave":
      return (x, y) => wave((x + y) * 5.5 * pace + phase) * 0.55 + wave((x - y) * 5.5 * pace) * 0.45;
    case "burst":
      return (x, y) => {
        const d = Math.hypot(x, y);
        return wave(14 * Math.atan2(y, x) + phase) * Math.min(1, d * 1.5) * Math.exp(-d * 0.45);
      };
    case "rings": // waves from two places, which cross
      return (x, y) => (wave(Math.hypot(x - 0.7, y) * 11) + wave(Math.hypot(x + 0.7, y) * 11)) ** 2 / 4;
    case "hole": // turns inwards and gets lost in the middle
      return (x, y) => {
        const d = Math.hypot(x, y);
        return wave(3 * Math.atan2(y, x) + 5.5 * Math.log(d + 0.05) + phase) * Math.min(1, d * 1.7) * Math.exp(-Math.max(0, d - 0.9) * 1.4);
      };
  }
}

const made = new Map<string, { strong: string; faint: string }>();

/** The dots as two SVG paths, the bright ones and the faint ones. */
export function halftone(words: string, width: number, height: number, gap: number, form?: Form) {
  const key = [words, width, height, gap, form].join("|");
  const before = made.get(key);
  if (before) return before;
  const next = numbers(words);
  const strength = pattern(form ?? FORMS[Math.floor(next() * FORMS.length)], next);
  const half = Math.min(width, height) / 2;
  const row = gap * 0.866;
  let strong = "";
  let faint = "";
  for (let j = 0, y = row / 2; y < height; j++, y += row) {
    for (let x = j % 2 ? gap : gap / 2; x < width; x += gap) {
      const value = Math.min(1, Math.max(0, strength((x - width / 2) / half, (y - height / 2) / half)));
      const r = gap * 0.46 * value ** 0.75;
      if (r < gap * 0.07) continue;
      const size = r.toFixed(1);
      const dot = `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${size} ${size} 0 1 0 ${(r * 2).toFixed(1)} 0a${size} ${size} 0 1 0 ${(-r * 2).toFixed(1)} 0`;
      if (value > 0.5) strong += dot;
      else faint += dot;
    }
  }
  const picture = { strong, faint };
  if (made.size > 300) made.clear();
  made.set(key, picture);
  return picture;
}
