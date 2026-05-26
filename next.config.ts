import type { NextConfig } from "next";

// The admin panel is deliberately invisible to search engines and to anyone
// who lands on the host accidentally. The header set here is layered on top
// of `<meta name="robots">` and `public/robots.txt` so it survives even if a
// page omits the meta tag.
const noindexHeaders = [
  { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive, nosnippet" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Lock down what can run in the admin app — no third-party JS, no inline
  // images from external origins. Tailwind compiles inline styles which
  // require 'unsafe-inline'; that's acceptable since there is no untrusted UGC.
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "img-src 'self' data:",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "connect-src 'self' " + (process.env.NEXT_PUBLIC_API_BASE || ""),
      "frame-ancestors 'none'",
      "base-uri 'self'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: noindexHeaders }];
  },
};

export default nextConfig;
