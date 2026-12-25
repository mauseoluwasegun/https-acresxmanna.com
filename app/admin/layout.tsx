import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ConvexClientProvider } from "@/components/providers/ConvexClientProvider";
import { getToken } from "@/lib/auth-server";
import { fontDisplay, fontSans, fontMono, fontLogo } from "@/lib/fonts";
import "../globals.css";

export const metadata: Metadata = {
  title: "Content Manager — AcresxManna",
  robots: { index: false, follow: false },
};

// The CMS is auth-gated and must never be prerendered. Without this, a build
// that runs without Convex env vars would try to statically render /admin and
// crash inside ConvexClientProvider instead of failing at runtime.
export const dynamic = "force-dynamic";

/**
 * Root layout for the CMS. `app/admin` sits outside `app/[locale]`, so it is a
 * root layout in its own right and must render `<html>`/`<body>`.
 */
export default async function AdminRootLayout({
  children,
}: {
  children: ReactNode;
}) {
  // Reading the session makes every /admin route dynamic and keeps the first
  // render authenticated. A missing Convex configuration must not crash the
  // build, so the token lookup degrades to `null`.
  const token = await getToken().catch(() => null);

  return (
    <html
      lang="en"
      className={`${fontDisplay.variable} ${fontSans.variable} ${fontMono.variable} ${fontLogo.variable}`}
    >
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">
        <ConvexClientProvider initialToken={token}>{children}</ConvexClientProvider>
      </body>
    </html>
  );
}
