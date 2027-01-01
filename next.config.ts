import type { NextConfig } from "next";
import { OPTIMIZED_IMAGE_HOSTS } from "./src/lib/image-hosts";

const nextConfig: NextConfig = {
  images: {
    // No `search` key: product image URLs carry query strings (e.g. ?v=…&width=330).
    remotePatterns: OPTIMIZED_IMAGE_HOSTS.map(({ hostname, pathname }) => ({
      protocol: 'https' as const,
      hostname,
      pathname,
    })),
  },
};

export default nextConfig;
