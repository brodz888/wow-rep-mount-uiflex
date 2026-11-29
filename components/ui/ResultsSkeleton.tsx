/**
 * Placeholder shaped like the results (hero card, tabs, mount cards) while a lookup runs,
 * so the page doesn't jump when the real content arrives. Server component: no JS needed.
 */
export default function ResultsSkeleton() {
  const block = "bg-surface border border-border rounded-xl motion-safe:animate-pulse";
  return (
    <div role="status" className="flex flex-col items-center gap-6 w-full max-w-2xl">
      <span className="sr-only">Looking up character…</span>

      {/* Same spot as the "← New search" link, to keep the layout steady */}
      <div className="h-5 w-full" aria-hidden="true" />

      <div className={`${block} flex items-center gap-4 px-5 py-4 w-full`} aria-hidden="true">
        <div className="h-20 w-20 rounded-lg bg-border shrink-0" />
        <div className="flex flex-col gap-2 flex-1">
          <div className="h-5 w-40 rounded bg-border" />
          <div className="h-4 w-24 rounded bg-border" />
          <div className="h-3 w-32 rounded bg-border" />
        </div>
      </div>

      <div className="flex flex-col gap-6 w-full" aria-hidden="true">
        <div className="flex flex-wrap gap-2">
          {[88, 120, 104, 96].map((w) => (
            <div key={w} className="h-7 rounded-lg bg-surface border border-border motion-safe:animate-pulse" style={{ width: w }} />
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className={`${block} h-32`} />
          ))}
        </div>
      </div>
    </div>
  );
}
