import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname, "../.."),
  async rewrites() {
    return [
      { source: "/api/:path*", destination: "http://177.93.129.153/api/:path*" },
      { source: "/media/:path*", destination: "http://177.93.129.153/media/:path*" },
    ];
  },
  async redirects() {
    return [
      { source: "/modalidades", destination: "/", permanent: true },
      { source: "/modalidades/:slug", destination: "/", permanent: true },
      { source: "/arenas", destination: "/", permanent: true },
      { source: "/arenas/:slug", destination: "/", permanent: true },
      { source: "/arena", destination: "/", permanent: true },
      { source: "/desafios", destination: "/", permanent: true },
      { source: "/desafios/:path*", destination: "/", permanent: true },
      { source: "/rankings", destination: "/", permanent: true },
    ];
  },
};

export default nextConfig;
