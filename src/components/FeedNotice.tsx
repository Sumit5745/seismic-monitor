import { AlertCircle, RefreshCw } from 'lucide-react';

interface StaleWarningProps {
  error: string;
  onRetry: () => void;
}

export function StaleFeedNotice({ error, onRetry }: StaleWarningProps) {
  return (
    <div
      role="alert"
      className="animate-fade-in flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-900/60 bg-amber-950/25 px-4 py-2.5 text-xs text-amber-200"
    >
      <div className="flex items-center gap-2">
        <AlertCircle className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
        <span>
          Live refresh failed ({error}). Showing cached data from last successful poll.
        </span>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="cursor-pointer rounded border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 font-medium text-amber-100 hover:bg-amber-500/25"
      >
        Retry
      </button>
    </div>
  );
}

export function FeedErrorState({ error, onRetry }: StaleWarningProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-lg border border-rose-900/50 bg-rose-950/15 px-6 py-16 text-center"
    >
      <AlertCircle className="h-7 w-7 text-rose-400" aria-hidden="true" />
      <h2 className="mt-3 text-sm font-semibold text-zinc-100">
        Unable to load USGS earthquake feed
      </h2>
      <p className="mt-1 max-w-md text-xs text-zinc-400">{error}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-md border border-rose-500/40 bg-rose-500/15 px-3.5 py-1.5 text-xs font-medium text-rose-100 transition hover:bg-rose-500/25"
      >
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        Retry connection
      </button>
    </div>
  );
}
