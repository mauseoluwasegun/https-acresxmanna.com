import { fileURLToPath } from "node:url";
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

const isDev = process.env.NODE_ENV !== 'production';

// Next.js injects inline scripts for hydration and inline styles for Tailwind,
// so 'unsafe-inline' is unavoidable without nonces (which would force every
// page dynamic). Everything else is locked to our own origin plus Convex.
const connectSrc = [
  "'self'",
  'https://*.convex.cloud',
  'wss://*.convex.cloud',
  'https://*.convex.site',
  ...(isDev
    ? ['ws://localhost:*', 'http://localhost:*', 'ws://127.0.0.1:*', 'http://127.0.0.1:*']
    : []),
].join(' ');

const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  // The CMS is never meant to be framed; dev keeps it looser so the local
  // preview webview still renders.
  isDev ? "frame-ancestors 'self'" : "frame-ancestors 'none'",
  "form-action 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data: https://fonts.gstatic.com",
  `connect-src ${connectSrc}`,
  "media-src 'self'",
  "worker-src 'self' blob:",
  ...(isDev ? [] : ['upgrade-insecure-requests']),
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
  // Stop browsers guessing a type — blocks HTML served from a stray upload
  // being treated as scriptable.
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  {
    key: 'X-Frame-Options',
    value: isDev ? 'SAMEORIGIN' : 'DENY',
  },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=()',
  },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Don't advertise the framework in responses.
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
  // A pnpm-workspace.yaml in the home directory otherwise makes Turbopack
  // guess a root above this repo and warn on every start.
  turbopack: {
    root: fileURLToPath(new URL(".", import.meta.url)),
  },
  async redirects() {
    const localePrefixes = [
      "",
      "/en",
      "/fr",
      "/tw",
      "/es",
      "/ru",
      "/pt",
      "/de",
      "/it",
      "/ar",
      "/zh-CN",
      "/nl",
    ];
    const legacyRoutes = [
      ["/expressions", "/our-brands"],
      ["/expressions/:path+", "/our-brands"],
      ["/brands", "/our-brands"],
      ["/brands/:path+", "/our-brands"],
      ["/partners", "/investors-partners"],
      ["/news", "/news-insights"],
    ];

    return localePrefixes.flatMap((prefix) =>
      legacyRoutes.map(([source, destination]) => ({
        source: `${prefix}${source}`,
        destination: `${prefix}${destination}`,
        permanent: true,
      })),
    );
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "coresg-normal.trae.ai",
        pathname: "/**",
      },
    ],
  },
};

export default withNextIntl(nextConfig);
