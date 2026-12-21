export const CardSkeleton = () => (
  <div className="bg-ink-800 border border-ink-700 rounded-xl overflow-hidden" aria-hidden="true">
    <div className="aspect-[2/3] bg-ink-700 animate-pulse" />
    <div className="p-3 space-y-2">
      <div className="h-3.5 w-4/5 rounded bg-ink-700 animate-pulse" />
      <div className="h-3 w-1/3 rounded bg-ink-700 animate-pulse" />
      <div className="h-3 w-1/2 rounded bg-ink-700 animate-pulse" />
      <div className="h-4 w-28 rounded bg-ink-700 animate-pulse" />
      <div className="h-8 w-full rounded bg-ink-700 animate-pulse" />
    </div>
  </div>
);

export const GridSkeleton = ({ count = 10 }) => (
  <div role="status" aria-live="polite">
    <span className="sr-only">Loading library…</span>
    <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2 sm:gap-3 md:gap-4">
      {Array.from({ length: count }).map((_, index) => (
        <CardSkeleton key={index} />
      ))}
    </div>
  </div>
);
