import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // better-sqlite3 is a native module — leave it to Node rather than bundling it.
  serverExternalPackages: ["better-sqlite3"],
};

export default nextConfig;
