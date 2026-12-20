import { Radio, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { FEED_CONFIG, FEED_SOURCE } from '../../constants';
import { formatClockTime, formatTimeAgo } from '../../lib/format';
import type { FeedSource } from '../../types/earthquake';

interface HeaderBarProps {
  lastUpdated: number | null;
  source: FeedSource | null;
  isStale: boolean;
  isRefreshing: boolean;
  onRefresh: () => void;
}

export function HeaderBar({
  lastUpdated,
  source,
  isStale,
  isRefreshing,
  onRefresh,
}: HeaderBarProps) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, FEED_CONFIG.clockTickMs);
    return () => window.clearInterval(id);
  }, []);

  const isAgeStale =
    lastUpdated !== null && nowMs - lastUpdated > FEED_CONFIG.staleThresholdMs;
  const showStale = isStale || isAgeStale;

  return (
    <header className="sticky top-0 z-20 border-b border-zinc-800/80 bg-[#09090b]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md border border-zinc-800 bg-[#111114]">
            <Radio className="h-4 w-4 text-sky-400" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-sm font-semibold tracking-tight text-zinc-100">
              Seismic Monitor
            </h1>
            <p className="text-[11px] text-zinc-500">
              USGS 24h GeoJSON · {FEED_CONFIG.pollIntervalMs / 1000}s poll
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {lastUpdated !== null && (
            <div
              aria-live="polite"
              className="flex h-8 items-center gap-2 rounded-md border border-zinc-800 bg-[#111114] px-2.5 text-xs"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  showStale ? 'bg-amber-400' : 'bg-emerald-400'
                }`}
                aria-hidden="true"
              />
              <span className="font-mono-num text-[11px] text-zinc-300">
                {formatClockTime(lastUpdated)} ({formatTimeAgo(lastUpdated, nowMs)})
              </span>
              {source === FEED_SOURCE.CACHE && (
                <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-zinc-400 uppercase">
                  Cached
                </span>
              )}
              {showStale && (
                <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-300 uppercase">
                  Stale
                </span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-zinc-800 bg-[#111114] px-2.5 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-900 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3 w-3 ${isRefreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            {isRefreshing ? 'Syncing' : 'Refresh'}
          </button>
        </div>
      </div>
    </header>
  );
}
