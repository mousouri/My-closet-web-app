import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "z-cdn.chatglm.cn",
      },
    ],
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  // Dev only: let phones/tablets on the local Wi-Fi load the dev server's JS
  // (Next.js blocks cross-origin dev resources by default). Ignored in production.
  allowedDevOrigins: ["192.168.0.80", "192.168.*.*", "10.*.*.*"],
};

export default nextConfig;
