import { Globe2 } from 'lucide-react';
import type { EarthquakeEvent } from '../api/types';
import { formatMagnitude } from '../lib/format';
import {
  classifySeverity,
  type AnomalyReason,
  type RegionSummary,
} from '../lib/seismic';
import { SEVERITY_META } from '../lib/severity';

interface RegionListProps {
  events: EarthquakeEvent[];
  regions: RegionSummary[];
  anomalyMap: Record<string, AnomalyReason[]>;
  activeRegionQuery: string;
  onSelectRegion: (region: string) => void;
}

function projectPoint(lat: number, lon: number): { x: number; y: number } {
  const clampedLon = Math.max(-180, Math.min(180, lon));
  const clampedLat = Math.max(-85, Math.min(85, lat));
  return {
    x: clampedLon + 180,
    y: 90 - clampedLat,
  };
}

export function RegionList({
  events,
  regions,
  anomalyMap,
  activeRegionQuery,
  onSelectRegion,
}: RegionListProps) {
  const topRegions = regions.slice(0, 8);
  const normalizedQuery = activeRegionQuery.trim().toLowerCase();

  return (
    <section
      aria-label="Global coordinate breakdown and top regions"
      className="rounded-xl border border-slate-800/90 bg-slate-900/80 p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold tracking-wide text-slate-200 uppercase">
            Regional Spread
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Epicenter scatter colored by severity and top active zones (click a region to filter)
          </p>
        </div>
        <Globe2 className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="overflow-hidden rounded-lg border border-slate-800 bg-slate-950/80 p-2 lg:col-span-7">
          <svg
            viewBox="0 0 360 180"
            className="h-48 w-full sm:h-56"
            role="img"
            aria-label="Spatial distribution of earthquake epicenters by latitude and longitude"
          >
            <line x1="0" y1="90" x2="360" y2="90" stroke="#1e293b" strokeWidth="0.8" />
            <line x1="180" y1="0" x2="180" y2="180" stroke="#1e293b" strokeWidth="0.8" />
            <line x1="0" y1="45" x2="360" y2="45" stroke="#0f172a" strokeWidth="0.6" />
            <line x1="0" y1="135" x2="360" y2="135" stroke="#0f172a" strokeWidth="0.6" />
            <line x1="90" y1="0" x2="90" y2="180" stroke="#0f172a" strokeWidth="0.6" />
            <line x1="270" y1="0" x2="270" y2="180" stroke="#0f172a" strokeWidth="0.6" />

            {events.map((event) => {
              const { x, y } = projectPoint(event.latitude, event.longitude);
              const isUnusual = Boolean(anomalyMap[event.id]?.length);
              const severity = classifySeverity(event.magnitude);
              const color = SEVERITY_META[severity].hex;
              const mag = event.magnitude ?? 1;
              const radius = Math.max(1.6, Math.min(7.5, mag * 1.05));

              return (
                <circle
                  key={event.id}
                  cx={x}
                  cy={y}
                  r={radius}
                  fill={color}
                  fillOpacity={isUnusual ? 0.9 : 0.55}
                  stroke={isUnusual ? '#f8fafc' : 'none'}
                  strokeWidth={isUnusual ? 0.7 : 0}
                >
                  <title>
                    {`M${formatMagnitude(event.magnitude)} · ${event.place} (${event.depthKm.toFixed(1)} km)`}
                  </title>
                </circle>
              );
            })}
          </svg>
          <div className="mt-1 flex items-center justify-between px-1 text-[10px] text-slate-500">
            <span>180°W</span>
            <span>White ring = flagged unusual event</span>
            <span>180°E</span>
          </div>
        </div>

        <div className="space-y-2 lg:col-span-5">
          {topRegions.length === 0 ? (
            <div className="flex h-full items-center justify-center py-8 text-xs text-slate-500">
              No regions match current filters
            </div>
          ) : (
            topRegions.map((item) => {
              const isSelected =
                normalizedQuery.length > 0 &&
                item.region.toLowerCase() === normalizedQuery;
              const maxSeverity = classifySeverity(item.maxMagnitude);
              const severityColor = SEVERITY_META[maxSeverity];

              return (
                <button
                  key={item.region}
                  type="button"
                  onClick={() => onSelectRegion(isSelected ? '' : item.region)}
                  className={`group flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border px-2.5 py-1.5 text-left transition ${
                    isSelected
                      ? 'border-sky-500/60 bg-sky-500/15'
                      : 'border-transparent hover:border-slate-800 hover:bg-slate-800/50'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-medium text-slate-200">
                        {item.region}
                      </span>
                      <span className="shrink-0 text-xs tabular-nums text-slate-400">
                        {item.count} ({item.sharePct.toFixed(0)}%) ·{' '}
                        <span className={severityColor.textClass}>
                          max M{formatMagnitude(item.maxMagnitude)}
                        </span>
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.max(4, item.sharePct)}%`,
                          backgroundColor:
                            item.unusualCount > 0 ? '#f97316' : severityColor.hex,
                        }}
                      />
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
