"use client";

import { useEffect } from "react";

/**
 * Catch-all for any error thrown while rendering a page (server or client).
 * Next.js shows this instead of a blank/broken screen. It must be a client component.
 */
export default function Error({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    // In production the message is hidden from the browser; `digest` matches the server log entry.
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="font-display text-2xl font-semibold text-primary">Something went wrong!</h1>
      <p className="text-sm text-muted">Try searching again.</p>
      {/* A plain link (not router.push) so the next search starts from a clean page load */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- full reload is intentional */}
      <a
        href="/"
        className="bg-gold text-void font-display font-semibold rounded-lg px-4 py-3 hover:opacity-90 transition-opacity"
      >
        Back to search
      </a>
    </main>
  );
}
