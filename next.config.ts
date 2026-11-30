import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Lets a second `next dev` run alongside the first (the dev lock lives in the dist dir).
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // The demo is fully client-side (data lives in localStorage), so the prerender-validation features are off.
  experimental: {
    agentUpgrade: "security",
  },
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
