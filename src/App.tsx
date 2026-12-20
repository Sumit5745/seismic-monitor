import { useCallback, useMemo, useState } from 'react';
import { ActionCards } from './components/alerts/ActionCards';
import { AlertBanner } from './components/AlertBanner';
import { ActivityChart } from './components/charts/ActivityChart';
import { EventTable } from './components/EventTable';
import { DashboardSkeleton } from './components/feedback/DashboardSkeleton';
import { ErrorBoundary } from './components/feedback/ErrorBoundary';
import {
  FeedErrorState,
  StaleFeedNotice,
} from './components/feedback/FeedNotice';
import { Filters } from './components/Filters';
import { HeaderBar } from './components/layout/HeaderBar';
import { MagnitudeChart } from './components/MagnitudeChart';
import { RegionList } from './components/RegionList';
import { StatCards } from './components/StatCards';
import { ANOMALY_FILTER } from './constants';
import { useDashboardParams } from './hooks/useDashboardParams';
import { useEarthquakes } from './hooks/useEarthquakes';
import {
  aggregateRegions,
  buildHourlyTimeline,
  buildMagnitudeBuckets,
  deriveAlertSummary,
  detectAnomalies,
  filterAndSortEvents,
} from './lib/seismic';
import type { AnomalyFilter } from './types/earthquake';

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

  const { filters, sort, setFilters, toggleSort, resetParams } =
    useDashboardParams();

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

  const handleResetFilters = useCallback(() => {
    resetParams();
    setFocusState({ eventId: null, trigger: 0 });
  }, [resetParams]);

  const handleSelectRegion = useCallback(
    (region: string) => {
      setFilters((prev) => ({ ...prev, regionQuery: region }));
    },
    [setFilters],
  );

  const handleSelectAnomalyFilter = useCallback(
    (anomalyFilter: AnomalyFilter) => {
      setFilters((prev) => ({ ...prev, anomalyFilter }));
    },
    [setFilters],
  );

  const handleFocusFromBanner = useCallback(
    (eventId: string) => {
      setFilters({
        minMagnitude: 0,
        regionQuery: '',
        anomalyFilter: ANOMALY_FILTER.ANY,
      });
      setFocusState((prev) => ({ eventId, trigger: prev.trigger + 1 }));
    },
    [setFilters],
  );

  const handleFocusFromMap = useCallback((eventId: string) => {
    setFocusState((prev) => ({ eventId, trigger: prev.trigger + 1 }));
  }, []);

  const handleSelectTableRow = useCallback((eventId: string | null) => {
    setFocusState((prev) => ({ eventId, trigger: prev.trigger }));
  }, []);

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:border focus:border-sky-500 focus:bg-zinc-950 focus:px-3 focus:py-1.5 focus:text-xs focus:font-medium focus:text-zinc-100"
      >
        Skip to main content
      </a>

      <HeaderBar
        lastUpdated={lastUpdated}
        source={source}
        isStale={isStale}
        isRefreshing={isRefreshing}
        onRefresh={refresh}
      />

      <main
        id="main-content"
        className="mx-auto max-w-7xl space-y-5 px-4 py-5 sm:px-6"
      >
        <ErrorBoundary>
          {error && events.length > 0 && (
            <StaleFeedNotice error={error} onRetry={refresh} />
          )}

          {isLoading && events.length === 0 ? (
            <DashboardSkeleton />
          ) : error && events.length === 0 ? (
            <FeedErrorState error={error} onRetry={refresh} />
          ) : (
            <div className="animate-fade-in space-y-5">
              <StatCards
                events={events}
                filteredCount={filteredEvents.length}
                unusualEvents={anomalyAnalysis.unusualEvents}
                clusterCount={anomalyAnalysis.clusters.length}
                lastUpdated={lastUpdated}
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

              <RegionList
                events={filteredEvents}
                regions={regions}
                anomalyMap={anomalyAnalysis.anomalyMap}
                activeRegionQuery={filters.regionQuery}
                onSelectRegion={handleSelectRegion}
                onSelectEvent={handleFocusFromMap}
              />

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="lg:col-span-6">
                  <MagnitudeChart
                    events={filteredEvents}
                    buckets={magnitudeBuckets}
                  />
                </div>
                <div className="lg:col-span-6">
                  <ActivityChart
                    events={filteredEvents}
                    timeline={hourlyTimeline}
                    anomalyMap={anomalyAnalysis.anomalyMap}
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
                onSortChange={toggleSort}
                onResetFilters={handleResetFilters}
              />
            </div>
          )}
        </ErrorBoundary>
      </main>
    </div>
  );
}
