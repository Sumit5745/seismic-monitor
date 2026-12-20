export function DashboardSkeleton() {
  return (
    <div className="space-y-4 animate-pulse" aria-label="Loading seismic data">
      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-zinc-800 bg-zinc-800 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-24 bg-[#111114] p-4">
            <div className="h-3 w-20 rounded bg-zinc-800" />
            <div className="mt-3 h-6 w-16 rounded bg-zinc-800" />
            <div className="mt-2.5 h-2.5 w-32 rounded bg-zinc-900" />
          </div>
        ))}
      </div>

      <div className="h-20 rounded-lg border border-zinc-800 bg-[#111114]" />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="h-72 rounded-lg border border-zinc-800 bg-[#111114] lg:col-span-6" />
        <div className="h-72 rounded-lg border border-zinc-800 bg-[#111114] lg:col-span-6" />
      </div>

      <div className="h-64 rounded-lg border border-zinc-800 bg-[#111114]" />
      <div className="h-80 rounded-lg border border-zinc-800 bg-[#111114]" />
    </div>
  );
}
