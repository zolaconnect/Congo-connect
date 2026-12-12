import type { NextConfig } from "next";
import path from "node:path";
import { loadEnvConfig } from "@next/env";

type App = "client" | "pro" | "admin";
const isDev = process.env.NODE_ENV !== "production";

// CSP : pas de nonce → 'unsafe-inline' pour les scripts Next (compromis documenté dans le README).
// object-src / base-uri / frame-ancestors / form-action sont verrouillés.
const buildCsp = (supabaseHost: string) => [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabaseHost ? "https://" + supabaseHost : ""} https://tile.openstreetmap.org`,
  "font-src 'self' data:",
  `connect-src 'self' ${supabaseHost ? "https://" + supabaseHost + " wss://" + supabaseHost : ""}${isDev ? " ws://localhost:*" : ""}`,
  "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

export function makeConfig(app: App, appDir: string): NextConfig {
  // Un seul fichier .env.local à la racine du dépôt, partagé par les 3 applications.
  loadEnvConfig(path.resolve(process.cwd(), "../.."), process.env.NODE_ENV !== "production", undefined, true);
  const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).host : "";
  const csp = buildCsp(supabaseHost);
  return {
    poweredByHeader: false,
    reactStrictMode: true,
    env: { NEXT_PUBLIC_APP: app },
    // Le code partagé (packages/core) est transpilé avec chaque application.
    experimental: { externalDir: true, serverActions: { bodySizeLimit: "1mb" } },
    outputFileTracingRoot: path.resolve(process.cwd(), "../.."),
    images: {
      formats: ["image/avif", "image/webp"],
      remotePatterns: supabaseHost ? [{ protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/**" }] : [],
    },
    async redirects() { return app === "admin" ? [{ source: "/", destination: "/admin", permanent: false }] : []; },
    async headers() {
      return [
        {
          source: "/:path*",
          headers: [
            { key: "Content-Security-Policy", value: csp },
            { key: "X-Content-Type-Options", value: "nosniff" },
            { key: "X-Frame-Options", value: "DENY" },
            { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
            { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), payment=()" },
            { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
            // L'administration n'est jamais indexée.
            ...(app === "admin" ? [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }, { key: "Cache-Control", value: "private, no-store" }] : []),
          ],
        },
        { source: "/images/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      ];
    },
  };
}
