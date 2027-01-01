import * as SecureStore from "expo-secure-store";
import { createContext, type PropsWithChildren, use, useCallback, useEffect, useState } from "react";
import { Appearance, Platform, useColorScheme } from "react-native";

// `accent` is for blue text and icons, `fill` for solid blue buttons and selected items, `tint` for pale blue areas.
// The website uses the same colours (globals.css).
const light = {
  bg: "#f3f4f7",
  panel: "#ffffff",
  bar: "#ffffff",
  raised: "#e9ecf1",
  chip: "#d8dde8",
  field: "#e4e8f0",
  line: "#a3acbb",
  accent: "#2a42aa",
  fill: "#2a42aa",
  onFill: "#ffffff",
  onFillSoft: "#d5dcf3",
  tint: "#dde4fb",
  ink: "#141922",
  soft: "#3a4558",
  muted: "#566074",
  verified: "#0b6b45",
  verifiedTint: "#d9f5e6",
  proposed: "#7d4e00",
  proposedTint: "#ffedc4",
  personal: "#a3245c",
  personalTint: "#ffdfea",
};
export type Colors = typeof light;
const dark: Colors = {
  bg: "#0d1017",
  panel: "#141922",
  bar: "#1b2230",
  raised: "#1b2230",
  chip: "#2b3446",
  field: "#1e2636",
  line: "#3a4558",
  accent: "#a3b4ff",
  fill: "#3450c4",
  onFill: "#ffffff",
  onFillSoft: "#d5dcf3",
  tint: "#1d2850",
  ink: "#e8eaf0",
  soft: "#c5cbd6",
  muted: "#a0a9b8",
  verified: "#6fe3ad",
  verifiedTint: "#12392b",
  proposed: "#ffd166",
  proposedTint: "#3d3010",
  personal: "#ff9fc0",
  personalTint: "#47192f",
};

// Font files are embedded at build time (see app.json).
// Android knows a font by its file's name, and an iPhone by the name inside the file.
export const font =
  Platform.OS === "ios"
    ? { body: "DMSans-Regular", bold: "DMSans-SemiBold", display: "BebasNeue-Regular" }
    : { body: "DMSans_400Regular", bold: "DMSans_600SemiBold", display: "BebasNeue_400Regular" };

type Scheme = "light" | "dark";
/** What was chosen: "auto" follows the phone. */
export type Look = Scheme | "auto";
const KEY = "curio-scheme";
const ThemeContext = createContext<{ scheme: Scheme; look: Look; choose: (look: Look) => void } | null>(null);

function savedLook(): Look {
  try {
    const saved = SecureStore.getItem(KEY);
    return saved === "light" || saved === "auto" ? saved : "dark";
  } catch {
    return "dark";
  }
}

export function ThemeProvider({ children }: PropsWithChildren) {
  const [look, setLook] = useState(savedLook);
  const phone = useColorScheme();
  const scheme = look !== "auto" ? look : phone === "light" ? "light" : "dark";
  // So the keyboard, alerts and other system parts match. On "auto" it lets go, and the phone's own setting comes through.
  useEffect(() => Appearance.setColorScheme(look), [look]);
  const choose = useCallback((next: Look) => {
    setLook(next);
    SecureStore.setItemAsync(KEY, next).catch(() => {});
  }, []);
  return <ThemeContext value={{ scheme, look, choose }}>{children}</ThemeContext>;
}

export function useTheme() {
  const value = use(ThemeContext);
  if (!value) throw new Error("useTheme needs a ThemeProvider");
  return value;
}

export const useColor = () => (useTheme().scheme === "dark" ? dark : light);

/** Styles that depend on the colours: made once for light and once for dark. */
export function makeStyles<T>(create: (color: Colors) => T) {
  const made: Partial<Record<Scheme, T>> = {};
  return function useStyles(): T {
    const { scheme } = useTheme();
    return (made[scheme] ??= create(scheme === "dark" ? dark : light));
  };
}

/** A plain card, set apart by its colour. */
export function useCard() {
  const color = useColor();
  return { borderRadius: 18, backgroundColor: color.panel };
}
