import * as SecureStore from "expo-secure-store";
import { createContext, type PropsWithChildren, use, useCallback, useEffect, useState } from "react";
import { Appearance } from "react-native";

// `accent` is for text, icons and outlines; `fill` is for solid blue areas. The website uses the same colours (globals.css).
const light = {
  accent: "#2a42aa",
  fill: "#2a42aa",
  onFill: "#ffffff",
  onFillSoft: "#d5dcf3",
  bg: "#eae8e4",
  panel: "#ffffff",
  raised: "#e4e8f7",
  chip: "#d5dcf3",
  line: "#6f7fc4",
  ink: "#1c2d7c",
  soft: "#33469f",
  muted: "#4f5c97",
};
export type Colors = typeof light;
const dark: Colors = {
  accent: "#a9b7ff",
  fill: "#3550c8",
  onFill: "#ffffff",
  onFillSoft: "#dbe2fb",
  bg: "#0c1024",
  panel: "#151b3a",
  raised: "#1e2650",
  chip: "#2a3468",
  line: "#5f72c8",
  ink: "#e9ecfb",
  soft: "#c6cff5",
  muted: "#a3add8",
};

// Font files are embedded at build time (see app.json).
export const font = { body: "DMSans_400Regular", bold: "DMSans_600SemiBold", display: "BebasNeue_400Regular" };

type Scheme = "light" | "dark";
const KEY = "curio-theme";
const ThemeContext = createContext<{ scheme: Scheme; toggle: () => void } | null>(null);

function savedScheme(): Scheme {
  try {
    return SecureStore.getItem(KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function ThemeProvider({ children }: PropsWithChildren) {
  const [scheme, setScheme] = useState(savedScheme);
  // So the keyboard, alerts and other system parts match.
  useEffect(() => Appearance.setColorScheme(scheme), [scheme]);
  const toggle = useCallback(() => {
    const next = scheme === "dark" ? "light" : "dark";
    setScheme(next);
    SecureStore.setItemAsync(KEY, next).catch(() => {});
  }, [scheme]);
  return <ThemeContext value={{ scheme, toggle }}>{children}</ThemeContext>;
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

/** A card with a thin outline. */
export function useCard() {
  const color = useColor();
  return { borderRadius: 18, borderWidth: 1, borderColor: color.accent, backgroundColor: color.panel };
}
