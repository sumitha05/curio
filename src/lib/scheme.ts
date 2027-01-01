export type Scheme = "auto" | "light" | "dark";

/** The chosen look, kept in the "scheme" cookie. Dark until something else is chosen. */
export const toScheme = (value: string | undefined): Scheme => (value === "auto" || value === "light" ? value : "dark");
