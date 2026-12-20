import { useMemo, useState } from 'react';
import { ActionCards } from './components/ActionCards';
import { AlertBanner } from './components/AlertBanner';
import { DashboardSkeleton } from './components/DashboardSkeleton';
import { ErrorBoundary } from './components/ErrorBoundary';
import { EventTable } from './components/EventTable';
import { FeedErrorState, StaleFeedNotice } from './components/FeedNotice';
import { Filters } from './components/Filters';
import { HeaderBar } from './components/HeaderBar';
import { MagnitudeChart } from './components/MagnitudeChart';
import { RegionList } from './components/RegionList';
import { StatCards } from './components/StatCards';
import { useDashboardParams } from './hooks/useDashboardParams';
import { useEarthquakes } from './hooks/useEarthquakes';
import {
  aggregateRegions,
  buildHourlyTimeline,
  buildMagnitudeBuckets,
  deriveAlertSummary,
  detectAnomalies,
  filterAndSortEvents,
  type AnomalyFilter,
} from './lib/seismic';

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

  const handleResetFilters = () => {
    resetParams();
    setFocusState({ eventId: null, trigger: 0 });
  };

  const handleSelectRegion = (region: string) => {
    setFilters((prev) => ({ ...prev, regionQuery: region }));
  };

  const handleSelectAnomalyFilter = (anomalyFilter: AnomalyFilter) => {
    setFilters((prev) => ({ ...prev, anomalyFilter }));
  };

  const handleFocusFromBanner = (eventId: string) => {
    setFilters({ minMagnitude: 0, regionQuery: '', anomalyFilter: 'any' });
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
      <HeaderBar
        lastUpdated={lastUpdated}
        source={source}
        isStale={isStale}
        isRefreshing={isRefreshing}
        onRefresh={refresh}
      />

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-5 sm:px-6">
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
