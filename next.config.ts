import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "rordjkrajudvvwtaqnjx.supabase.co" },
    ],
  },
};

export default nextConfig;
