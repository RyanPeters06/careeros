import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Workspace packages ship TypeScript source.
  transpilePackages: ["@careeros/core", "@careeros/db"],
};

export default nextConfig;
