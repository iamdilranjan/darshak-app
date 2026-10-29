import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Datasets, dashboards and chat now live together on one report screen.
  async redirects() {
    return [
      { source: "/app/datasets", destination: "/app/reports", permanent: false },
      { source: "/app/datasets/:id", destination: "/app/reports/:id", permanent: false },
      { source: "/app/dashboards/:path*", destination: "/app", permanent: false },
      { source: "/app/chat", destination: "/app", permanent: false },
    ];
  },
  partialPrefetching: true,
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
