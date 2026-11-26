import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  devIndicators: false,
  images: {
    localPatterns: [
      {
        pathname: "/media/**",
      },
      { pathname: "/internal/catalog/video/**" },
      {
        pathname: "/assets/logo/**",
      },
    ],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "qwxybvmklbhsvpmwthfn.supabase.co",
      },
    ],
  },
}

export default nextConfig
