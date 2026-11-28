import type { NextConfig } from "next";

// The API's origin is the only other place the browser may talk to.
const apiOrigin = new URL(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000").origin;
const isDev = process.env.NODE_ENV !== "production";

// Content Security Policy: what the browser may load and where it may send
// data. If an attacker ever got markup into a page, this stops it loading
// scripts from their server or sending a stolen login token anywhere but our
// own API, and stops other sites framing ours to trick clicks.
//
// script-src still allows inline scripts: Next.js and the theme switcher
// inject small inline bootstraps, and nonces would make every page dynamic.
// The first line of defence against injected script is that React escapes
// all text and the app never renders raw HTML.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self' ${apiOrigin}${isDev ? " ws:" : ""}`,
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  // Don't guess file types from their contents (a "text" upload run as script).
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Older browsers' version of frame-ancestors 'none'.
  { key: "X-Frame-Options", value: "DENY" },
  // Other sites see only our origin, never a full URL with an ID or token in it.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Features this app never uses can't be switched on by injected code.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
