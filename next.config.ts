import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Old links from the previous game keep working.
  async redirects() {
    return [
      { source: "/play", destination: "/", permanent: false },
      { source: "/play/:path*", destination: "/", permanent: false },
      { source: "/admin", destination: "/", permanent: false },
    ];
  },
};

export default nextConfig;
