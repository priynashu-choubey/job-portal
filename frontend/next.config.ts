import type { NextConfig } from "next";
import path from "node:path";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath: basePath || undefined,
  outputFileTracingRoot: path.join(__dirname, ".."),
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
