export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-md bg-[#E5E7EB] ${className}`}
    />
  );
}

export function ListSkeletonRows({ rows = 4 }: { rows?: number }) {
  return (
    <div className="bg-white border border-[#DCE1E7] rounded-lg divide-y divide-[#EFF2F5]">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="px-5 py-4 flex items-center justify-between gap-4">
          <div className="space-y-2 flex-1 min-w-0">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-4 w-2/3 max-w-sm" />
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

