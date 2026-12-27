import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allows CI and local production checks to avoid the active dev server's .next directory.
  distDir: process.env.NEXT_BUILD_DIST_DIR ?? ".next",
  poweredByHeader: false,
  experimental: {
    serverActions: {
      bodySizeLimit: "7mb",
    },
  },
  async rewrites() {
    const entryPath = process.env.ADMIN_ENTRY_PATH;
    if (!entryPath) return [];
    if (!/^[A-Za-z0-9_-]{32,128}$/.test(entryPath)) {
      throw new Error("ADMIN_ENTRY_PATH must contain 32 to 128 URL-safe characters.");
    }
    return [{ source: `/${entryPath}`, destination: "/admin" }];
  },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    }];
  },
};

export default nextConfig;
