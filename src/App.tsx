import { AlertCircle, Radio, RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ActionCards } from './components/ActionCards';
import { ActivityTimelineChart } from './components/ActivityTimelineChart';
import { AlertBanner } from './components/AlertBanner';
import { DashboardSkeleton } from './components/DashboardSkeleton';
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
  const [focusedEventId, setFocusedEventId] = useState<string | null>(null);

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
    setFocusedEventId(null);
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

  const handleFocusEvent = (eventId: string) => {
    setFocusedEventId(eventId);
    setFilters((prev) => ({
      ...prev,
      minMagnitude: 0,
      regionQuery: '',
      anomalyFilter: 'any',
    }));
    window.requestAnimationFrame(() => {
      const target = document.getElementById(`event-row-${eventId}`);
      target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-20 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-sky-500/30 bg-sky-500/10">
              <Radio className="h-5 w-5 text-sky-400" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-slate-50">
                Seismic Monitor
              </h1>
              <p className="text-xs text-slate-400">
                USGS 24-hour GeoJSON feed · polls every 60s
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {lastUpdated !== null && (
              <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-1.5 text-xs">
                <span
                  className={`h-2 w-2 rounded-full ${
                    isStale ? 'bg-amber-400' : 'bg-emerald-400'
                  }`}
                  aria-hidden="true"
                />
                <span className="text-slate-300 tabular-nums">
                  Updated {formatClockTime(lastUpdated)} ({formatTimeAgo(lastUpdated)})
                </span>
                {source === 'cache' && (
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-400 uppercase">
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
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-100 transition hover:border-slate-600 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              {isRefreshing ? 'Refreshing' : 'Refresh'}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {error && events.length > 0 && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-800/70 bg-amber-950/30 px-4 py-3 text-xs text-amber-200"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
              <span>
                Live refresh failed ({error}). Displaying cached data from last successful poll.
              </span>
            </div>
            <button
              type="button"
              onClick={refresh}
              className="cursor-pointer rounded-md border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 font-medium text-amber-100 hover:bg-amber-500/25"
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
            className="flex flex-col items-center justify-center rounded-xl border border-rose-900/60 bg-rose-950/20 px-6 py-16 text-center"
          >
            <AlertCircle className="h-8 w-8 text-rose-400" aria-hidden="true" />
            <h2 className="mt-3 text-base font-semibold text-slate-100">
              Unable to load USGS earthquake feed
            </h2>
            <p className="mt-1 max-w-md text-sm text-slate-400">{error}</p>
            <button
              type="button"
              onClick={refresh}
              className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-rose-500/50 bg-rose-500/20 px-4 py-2 text-sm font-medium text-rose-100 transition hover:bg-rose-500/30"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry connection
            </button>
          </div>
        ) : (
          <>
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
              onFocusEvent={handleFocusEvent}
            />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <MagnitudeChart
                  buckets={magnitudeBuckets}
                  totalEvents={filteredEvents.length}
                />
              </div>
              <div className="lg:col-span-6">
                <ActivityTimelineChart
                  timeline={hourlyTimeline}
                  totalEvents={filteredEvents.length}
                />
              </div>
            </div>

            <RegionList
              events={filteredEvents}
              regions={regions}
              anomalyMap={anomalyAnalysis.anomalyMap}
              activeRegionQuery={filters.regionQuery}
              onSelectRegion={handleSelectRegion}
            />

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
              focusedEventId={focusedEventId}
              onSortChange={handleSortChange}
              onResetFilters={handleResetFilters}
            />
          </>
        )}
      </main>
    </div>
  );
}
