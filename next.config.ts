import path from "path";
import type { NextConfig } from "next";

const projectRoot = path.resolve(__dirname);

const nextConfig: NextConfig = {
  // Keep Turbopack inside this app. A lockfile in the home folder
  // otherwise makes it watch the whole Mac and run it out of memory.
  turbopack: {
    root: projectRoot,
  },
  outputFileTracingRoot: projectRoot,
  allowedDevOrigins: ["127.0.0.1"],
};

export default nextConfig;
