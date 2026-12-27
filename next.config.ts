import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "api.sandbox.midtrans.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "api.midtrans.com",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
