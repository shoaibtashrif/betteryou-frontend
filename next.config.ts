import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'no-referrer' },
      { key: 'Permissions-Policy', value: 'camera=(), geolocation=(), microphone=(self)' },
      { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'" },
      { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
    ] }, {
      // Only the public, decorative landing demo may be embedded by this site.
      source: '/demos/landing/index.html', headers: [
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        { key: 'Content-Security-Policy', value: "frame-ancestors 'self'; default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'" },
      ],
    }];
  },
  experimental: {
    // The CLI checker cannot capture child-process output in some container/sandbox
    // runtimes. TypeScript 5 provides the compiler API, so use that supported path.
    useTypeScriptCli: false,
  },
};

export default nextConfig;
