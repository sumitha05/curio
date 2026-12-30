import type { Metadata, Viewport } from "next";
import "@fontsource/bebas-neue";
import "@fontsource-variable/dm-sans";
import "./globals.css";

export const metadata: Metadata = {
  title: "Curio",
  description: "Make curiosity visible, interconnected and reusable.",
};

export const viewport: Viewport = { themeColor: "#0d1017", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full font-sans text-sm leading-5">{children}</body>
    </html>
  );
}
