import type { MetadataRoute } from "next";

/** Lets Curio be added to a phone's home screen from the browser. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Curio",
    short_name: "Curio",
    description: "Keeps the things you wonder about, and shows you how they connect.",
    start_url: "/universe",
    display: "standalone",
    background_color: "#0d1017",
    theme_color: "#0d1017",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
