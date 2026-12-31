import { Moon, Sun } from "lucide-react-native";
import { useColor, useTheme } from "@/lib/theme";
import { IconButton } from "./Screen";

export function ThemeButton() {
  const color = useColor();
  const { scheme, toggle } = useTheme();
  const Icon = scheme === "dark" ? Sun : Moon;
  return (
    <IconButton label={scheme === "dark" ? "Switch to light mode" : "Switch to dark mode"} onPress={toggle}>
      <Icon color={color.accent} size={24} />
    </IconButton>
  );
}
