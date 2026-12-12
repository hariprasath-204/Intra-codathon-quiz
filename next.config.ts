import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/exam/:path*",
        headers: [
          {
            key: "Permissions-Policy",
            value: "fullscreen=(self), keyboard-map=(self), clipboard-read=(), clipboard-write=()",
          },
        ],
      },
      {
        source: "/(.*)",
        headers: [
          {
            key: "Permissions-Policy",
            value: "fullscreen=(self), keyboard-map=(self)",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
