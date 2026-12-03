export interface LoadingStateProps {
  label?: string;
  cards?: number;
  className?: string;
}

export function LoadingState({
  label = "Loading workspace data...",
  cards = 3,
  className = "",
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={["space-y-4", className].filter(Boolean).join(" ")}
    >
      <span className="sr-only">{label}</span>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: cards }).map((_, idx) => (
          <div
            key={idx}
            aria-hidden="true"
            className="rounded-xl border border-glacier/30 bg-navy-deep p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="h-5 w-20 animate-pulse rounded-full bg-navy-ocean" />
              <div className="h-8 w-8 animate-pulse rounded-lg bg-navy-ocean" />
            </div>
            <div className="mt-4 h-5 w-3/4 animate-pulse rounded bg-glacier/25" />
            <div className="mt-2 h-4 w-1/2 animate-pulse rounded bg-navy-ocean" />
            <div className="mt-4 space-y-2">
              <div className="h-3.5 w-full animate-pulse rounded bg-navy-ocean" />
              <div className="h-3.5 w-5/6 animate-pulse rounded bg-navy-ocean" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
