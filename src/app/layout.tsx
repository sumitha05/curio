import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import "@fontsource/bebas-neue";
import "@fontsource-variable/dm-sans";
import { toScheme } from "@/lib/scheme";
import "./globals.css";

export const metadata: Metadata = {
  title: "Curio",
  description: "Make curiosity visible, interconnected and reusable.",
};

const getScheme = async () => toScheme((await cookies()).get("scheme")?.value);
const PAGE = { light: "#f3f4f7", dark: "#0d1017" };

export async function generateViewport(): Promise<Viewport> {
  const scheme = await getScheme();
  const themeColor = scheme === "auto" ? (["light", "dark"] as const).map((look) => ({ media: `(prefers-color-scheme: ${look})`, color: PAGE[look] })) : PAGE[scheme];
  return { themeColor, viewportFit: "cover" };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // ThemeChoice changes data-theme in the browser.
    <html lang="en" data-theme={await getScheme()} suppressHydrationWarning className="h-full antialiased">
      <body className="min-h-full font-sans text-sm leading-5">{children}</body>
    </html>
  );
}
