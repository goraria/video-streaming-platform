import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  transpilePackages: ["@gorth/primitive"],

  devIndicators: false,
  images: {
    localPatterns: [
      {
        pathname: "/media/**",
      },
      {
        pathname: "/logo/**",
      },
    ],
    // domains: ["qwxybvmklbhsvpmwthfn.supabase.co"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "image.mux.com",
      },
      {
        protocol: "https",
        hostname: "qwxybvmklbhsvpmwthfn.supabase.co",
        // pathname: "/storage/v1/object/public/**",
      },
    ],
  },
};

export default nextConfig;
