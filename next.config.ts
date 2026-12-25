import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { checkEnv } from "./lib/check-env.mjs";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // While developing: lets a phone on the same Wi-Fi open the site at this computer's own address. Without it the page loads but no script runs.
  allowedDevOrigins: Object.values(networkInterfaces()).flatMap((list) => list ?? []).filter((n) => n.family === "IPv4" && !n.internal).map((n) => n.address),
  // The local stand-in database loads its own wasm files, so it must not be bundled. The same goes for harfbuzzjs.
  serverExternalPackages: ["@electric-sql/pglite", "harfbuzzjs"],
  // Read from disk while drawing, so the build cannot see that they are needed.
  outputFileTracingIncludes: {
    "/list/picture": ["./assets/fonts/*", "./public/products/*.svg", "./public/logo-white.svg", "./node_modules/harfbuzzjs/dist/harfbuzz.wasm"],
  },
  headers: async () => [{
    source: "/:path*",
    headers: [
      { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ],
  }],
};

export default function config(phase: string) {
  checkEnv(process.env, phase === PHASE_PRODUCTION_BUILD);
  return nextConfig;
}
