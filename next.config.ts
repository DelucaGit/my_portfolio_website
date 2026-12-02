import type { NextConfig } from "next";

const testBuildDir = process.env.E2E_ENDED_PROJECT
  ? "out-ended"
  : process.env.E2E_FEATURED_PROJECT
    ? "out-featured"
    : undefined;

const nextConfig: NextConfig = {
  output: "export",
  ...(testBuildDir ? { distDir: testBuildDir } : {}),
  trailingSlash: true,
  devIndicators: false,
};

export default nextConfig;
