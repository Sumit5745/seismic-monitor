import { AlertCircle, Radio, RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ActionCards } from './components/ActionCards';
import { AlertBanner } from './components/AlertBanner';
import { DashboardSkeleton } from './components/DashboardSkeleton';
import { ErrorBoundary } from './components/ErrorBoundary';
import { EventTable } from './components/EventTable';
import { Filters } from './components/Filters';
import { MagnitudeChart } from './components/MagnitudeChart';
import { RegionList } from './components/RegionList';
import { StatCards } from './components/StatCards';
import { useEarthquakes } from './hooks/useEarthquakes';
import { formatClockTime, formatTimeAgo } from './lib/format';
import {
  aggregateRegions,
  buildHourlyTimeline,
  buildMagnitudeBuckets,
  deriveAlertSummary,
  detectAnomalies,
  filterAndSortEvents,
  type AnomalyFilter,
  type EventFilters,
  type EventSort,
  type SortField,
} from './lib/seismic';

const DEFAULT_FILTERS: EventFilters = {
  minMagnitude: 0,
  regionQuery: '',
  anomalyFilter: 'all',
};

const DEFAULT_SORT: EventSort = {
  field: 'time',
  direction: 'desc',
};

export function App() {
  const {
    events,
    lastUpdated,
    source,
    isLoading,
    isRefreshing,
    isStale,
    error,
    refresh,
  } = useEarthquakes();

  const [filters, setFilters] = useState<EventFilters>(DEFAULT_FILTERS);
  const [sort, setSort] = useState<EventSort>(DEFAULT_SORT);
  const [focusState, setFocusState] = useState<{
    eventId: string | null;
    trigger: number;
  }>({ eventId: null, trigger: 0 });

  const anomalyAnalysis = useMemo(() => detectAnomalies(events), [events]);

  const alertSummary = useMemo(
    () => deriveAlertSummary(events, anomalyAnalysis),
    [events, anomalyAnalysis],
  );

  const filteredEvents = useMemo(
    () =>
      filterAndSortEvents(
        events,
        filters,
        sort,
        anomalyAnalysis.anomalyMap,
      ),
    [events, filters, sort, anomalyAnalysis.anomalyMap],
  );

  const magnitudeBuckets = useMemo(
    () => buildMagnitudeBuckets(filteredEvents, anomalyAnalysis.anomalyMap),
    [filteredEvents, anomalyAnalysis.anomalyMap],
  );

  const hourlyTimeline = useMemo(
    () => buildHourlyTimeline(filteredEvents, anomalyAnalysis.anomalyMap),
    [filteredEvents, anomalyAnalysis.anomalyMap],
  );

  const regions = useMemo(
    () => aggregateRegions(filteredEvents, anomalyAnalysis.anomalyMap),
    [filteredEvents, anomalyAnalysis.anomalyMap],
  );

  const handleSortChange = (field: SortField) => {
    setSort((prev) => {
      if (prev.field === field) {
        return {
          field,
          direction: prev.direction === 'desc' ? 'asc' : 'desc',
        };
      }
      return {
        field,
        direction: field === 'place' ? 'asc' : 'desc',
      };
    });
  };

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setFocusState({ eventId: null, trigger: 0 });
  };

  const handleSelectRegion = (region: string) => {
    setFilters((prev) => ({
      ...prev,
      regionQuery: region,
    }));
  };

  const handleSelectAnomalyFilter = (anomalyFilter: AnomalyFilter) => {
    setFilters((prev) => ({
      ...prev,
      anomalyFilter,
    }));
  };

  const handleFocusFromBanner = (eventId: string) => {
    setFilters({
      minMagnitude: 0,
      regionQuery: '',
      anomalyFilter: 'any',
    });
    setFocusState((prev) => ({ eventId, trigger: prev.trigger + 1 }));
  };

  const handleFocusFromMap = (eventId: string) => {
    setFocusState((prev) => ({ eventId, trigger: prev.trigger + 1 }));
  };

  const handleSelectTableRow = (eventId: string | null) => {
    setFocusState((prev) => ({ eventId, trigger: prev.trigger }));
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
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
                USGS 24h GeoJSON · 60s poll
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {lastUpdated !== null && (
              <div className="flex h-8 items-center gap-2 rounded-md border border-zinc-800 bg-[#111114] px-2.5 text-xs">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isStale ? 'bg-amber-400' : 'bg-emerald-400'
                  }`}
                  aria-hidden="true"
                />
                <span className="font-mono-num text-[11px] text-zinc-300">
                  {formatClockTime(lastUpdated)} ({formatTimeAgo(lastUpdated)})
                </span>
                {source === 'cache' && (
                  <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-zinc-400 uppercase">
                    Cached
                  </span>
                )}
                {isStale && (
                  <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-300 uppercase">
                    Stale
                  </span>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={refresh}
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

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-5 sm:px-6">
        <ErrorBoundary>
          {error && events.length > 0 && (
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
                onClick={refresh}
                className="cursor-pointer rounded border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 font-medium text-amber-100 hover:bg-amber-500/25"
              >
                Retry
              </button>
            </div>
          )}

          {isLoading && events.length === 0 ? (
            <DashboardSkeleton />
          ) : error && events.length === 0 ? (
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
                onClick={refresh}
                className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-md border border-rose-500/40 bg-rose-500/15 px-3.5 py-1.5 text-xs font-medium text-rose-100 transition hover:bg-rose-500/25"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry connection
              </button>
            </div>
          ) : (
            <div className="animate-fade-in space-y-5">
              <StatCards
                events={events}
                filteredCount={filteredEvents.length}
                unusualEvents={anomalyAnalysis.unusualEvents}
                clusterCount={anomalyAnalysis.clusters.length}
              />

              <AlertBanner
                alertSummary={alertSummary}
                unusualEvents={anomalyAnalysis.unusualEvents}
                reasonCounts={anomalyAnalysis.reasonCounts}
                anomalyFilter={filters.anomalyFilter}
                isStale={isStale}
                onSelectAnomalyFilter={handleSelectAnomalyFilter}
                onFocusEvent={handleFocusFromBanner}
              />

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="lg:col-span-6">
                  <MagnitudeChart
                    events={filteredEvents}
                    buckets={magnitudeBuckets}
                    timeline={hourlyTimeline}
                    anomalyMap={anomalyAnalysis.anomalyMap}
                    onSelectEvent={handleFocusFromMap}
                  />
                </div>
                <div className="lg:col-span-6">
                  <RegionList
                    events={filteredEvents}
                    regions={regions}
                    anomalyMap={anomalyAnalysis.anomalyMap}
                    activeRegionQuery={filters.regionQuery}
                    onSelectRegion={handleSelectRegion}
                    onSelectEvent={handleFocusFromMap}
                  />
                </div>
              </div>

              <ActionCards
                activeLevel={alertSummary.level}
                cards={alertSummary.allCards}
              />

              <Filters
                filters={filters}
                matchedCount={filteredEvents.length}
                totalCount={events.length}
                onChange={setFilters}
                onReset={handleResetFilters}
              />

              <EventTable
                events={filteredEvents}
                anomalyMap={anomalyAnalysis.anomalyMap}
                sort={sort}
                focusedEventId={focusState.eventId}
                focusTrigger={focusState.trigger}
                onSelectEvent={handleSelectTableRow}
                onSortChange={handleSortChange}
                onResetFilters={handleResetFilters}
              />
            </div>
          )}
        </ErrorBoundary>
      </main>
    </div>
  );
}
