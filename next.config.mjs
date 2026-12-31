/** @type {import('next').NextConfig} */
const rawDevOrigins = process.env.DEV_ALLOWED_ORIGINS || "";
const devOrigins = rawDevOrigins
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const backendOrigin = (
  process.env.BACKEND_API_URL || "https://vardhmanbackend-production.up.railway.app"
)
  .trim()
  .replace(/\/+$/, "");

let backendHostname = "vardhmanbackend-production.up.railway.app";
try {
  backendHostname = new URL(backendOrigin).hostname;
} catch {
  // Keep default Railway hostname
}

const nextConfig = {
  allowedDevOrigins: devOrigins,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: backendHostname,
        pathname: "/api/v1/uploads/files/**",
      },
      {
        protocol: "https",
        hostname: "vardhmanbackend-production.up.railway.app",
        pathname: "/api/v1/uploads/files/**",
      },
      {
        protocol: "https",
        hostname: "**.backblazeb2.com",
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: "4000",
        pathname: "/api/v1/uploads/files/**",
      },
    ],
  },
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: `${backendOrigin}/api/v1/:path*`,
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
