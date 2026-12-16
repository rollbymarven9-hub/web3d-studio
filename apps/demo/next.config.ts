import type { NextConfig } from "next";

/**
 * Static export: the site is plain HTML/CSS/JS in `out/`, deployable to any static host.
 * Cache Components and Partial Prefetching are not supported with `output: 'export'`
 * (see node_modules/next/dist/docs/app/guides/static-exports.md), so they stay off.
 */
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  turbopack: {
    // The repository has its own lockfile above this one (the MCP servers). Without an explicit
    // root, Next.js picks the repository instead of the app and warns about it.
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
