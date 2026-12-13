import type { NextConfig } from "next";

const backendUrl = (process.env.KALORA_BACKEND_URL ?? "http://127.0.0.1:8080").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [
      {
        source: "/api/telemetry/stream",
        destination: `${backendUrl}/api/v1/telemetry/stream`,
      },
      {
        source: "/api/kalora/:path*",
        destination: `${backendUrl}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
