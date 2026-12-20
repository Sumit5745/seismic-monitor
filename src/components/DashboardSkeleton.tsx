export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-label="Loading seismic data">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-28 rounded-xl border border-slate-800 bg-slate-900/70 p-4"
          >
            <div className="h-3 w-24 rounded bg-slate-800" />
            <div className="mt-4 h-7 w-20 rounded bg-slate-800" />
            <div className="mt-3 h-3 w-36 rounded bg-slate-800/80" />
          </div>
        ))}
      </div>

      <div className="h-28 rounded-xl border border-slate-800 bg-slate-900/70 p-5" />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="h-80 rounded-xl border border-slate-800 bg-slate-900/70 lg:col-span-6" />
        <div className="h-80 rounded-xl border border-slate-800 bg-slate-900/70 lg:col-span-6" />
      </div>

      <div className="h-96 rounded-xl border border-slate-800 bg-slate-900/70" />
    </div>
  );
}
