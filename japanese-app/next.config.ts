import type { NextConfig } from "next";

// On GitHub Pages the site lives at /<repo-name>/, so the deploy workflow sets
// NEXT_PUBLIC_BASE_PATH. Locally it stays empty.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export", // fully static: no server, no API routes
  trailingSlash: true, // /kana/ -> kana/index.html (works on any static host)
  basePath,
  images: { unoptimized: true },
};

export default nextConfig;
