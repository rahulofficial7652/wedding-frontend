import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
      {
        protocol: "http",
        hostname: "localhost",
      },
    ],
  },
  reactStrictMode: true,
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: "https://run.app*",
      },
      {
        source: "/oauth2/:path*",
        destination: "https://run.app*",
      },
      {
        source: "/login/oauth2/:path*",
        destination: "https://run.app*",
      },
    ];
  },
};

export default nextConfig;
