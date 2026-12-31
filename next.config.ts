import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets a phone on the home Wi-Fi use the dev server.
  allowedDevOrigins: ["192.168.1.*"],
  experimental: { serverActions: { bodySizeLimit: "4mb" } }, // room for one photo
  serverExternalPackages: ["@electric-sql/pglite"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
