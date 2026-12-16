export default function Skeleton({ className = 'h-4 w-full' }) {
  return <div aria-hidden className={`animate-pulse rounded-button bg-border ${className}`} />;
}

export function PageSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Memuat halaman" className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-11 w-40" />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-24 w-full rounded-card" />
        ))}
      </div>
      <Skeleton className="h-64 w-full rounded-card" />
    </div>
  );
}
