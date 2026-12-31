import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import "@fontsource/bebas-neue";
import "@fontsource-variable/dm-sans";
import "./globals.css";

export const metadata: Metadata = {
  title: "Curio",
  description: "Make curiosity visible, interconnected and reusable.",
};

const isDark = async () => (await cookies()).get("scheme")?.value !== "light";

export async function generateViewport(): Promise<Viewport> {
  return { themeColor: (await isDark()) ? "#0d1017" : "#f3f4f7", viewportFit: "cover" };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The theme button changes data-theme in the browser.
    <html lang="en" data-theme={(await isDark()) ? "dark" : "light"} suppressHydrationWarning className="h-full antialiased">
      <body className="min-h-full font-sans text-sm leading-5">{children}</body>
    </html>
  );
}
