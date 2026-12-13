"use client";

import "./globals.css";

/**
 * Last line of defence: used only if the root layout itself fails, which error.tsx can't catch.
 * It replaces the layout, so it has to render its own <html> and <body>.
 */
export default function GlobalError() {
  return (
    <html lang="en">
      <body>
        <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
          <h1 className="text-2xl font-semibold text-primary">Something went wrong!</h1>
          <p className="text-sm text-muted">Try searching again.</p>
          {/* Full reload on purpose: the root layout failed, so start completely fresh */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className="bg-gold text-void font-semibold rounded-lg px-4 py-3 hover:opacity-90">
            Back to search
          </a>
        </main>
      </body>
    </html>
  );
}
