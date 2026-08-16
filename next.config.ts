import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // better-sqlite3 is a native module — leave it to Node rather than bundling it.
  serverExternalPackages: ["better-sqlite3"],
  experimental: {
    serverActions: {
      // Notes carry photos straight off a phone camera, which blow past the
      // 1 MB default many times over.
      bodySizeLimit: "50mb",
    },
  },
};

export default nextConfig;
