import type { NextConfig } from "next";
import { getOutputDir } from "./src/lib/build-inputs";

// A test scenario builds into its own folder (see getOutputDir).
const outputDir = getOutputDir();

const nextConfig: NextConfig = {
  output: "export",
  ...(outputDir ? { distDir: outputDir } : {}),
  trailingSlash: true,
  devIndicators: false,
};

export default nextConfig;
