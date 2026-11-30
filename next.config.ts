import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
  },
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
  // /bo-api/* is handled by app/bo-api/[...path]/route.ts
  // (strips WWW-Authenticate so the browser never shows HTTP Basic dialogs)
};

export default nextConfig;
