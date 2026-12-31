export const color = {
  accent: "#2a42aa",
  onAccent: "#ffffff",
  onAccentSoft: "#d5dcf3",
  bg: "#eae8e4",
  panel: "#ffffff",
  raised: "#e4e8f7",
  chip: "#d5dcf3",
  line: "#6f7fc4",
  ink: "#1c2d7c",
  soft: "#33469f",
  muted: "#4f5c97",
};

/** A white card with a thin blue outline. */
export const card = { borderRadius: 18, borderWidth: 1, borderColor: color.accent, backgroundColor: color.panel };

// Font files are embedded at build time (see app.json).
export const font = { body: "DMSans_400Regular", bold: "DMSans_600SemiBold", display: "BebasNeue_400Regular" };
