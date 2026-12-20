import { Globe2 } from 'lucide-react';
import type { EarthquakeEvent } from '../api/types';
import { formatMagnitude } from '../lib/format';
import type { AnomalyReason, RegionSummary } from '../lib/seismic';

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
  const topRegions = regions.slice(0, 7);
  const normalizedQuery = activeRegionQuery.trim().toLowerCase();

  return (
    <section
      aria-label="Global coordinate breakdown and top regions"
      className="flex flex-col rounded-xl border border-slate-800/90 bg-slate-900/80 p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold tracking-wide text-slate-200 uppercase">
            Regional Spread
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Coordinate scatter and highest-activity zones (click region to filter)
          </p>
        </div>
        <Globe2 className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
      </div>

      <div className="mt-3 overflow-hidden rounded-lg border border-slate-800 bg-slate-950/80 p-2">
        <svg
          viewBox="0 0 360 180"
          className="h-36 w-full"
          role="img"
          aria-label="Spatial distribution of earthquake epicenters by latitude and longitude"
        >
          {/* Lat/Lon graticule lines */}
          <line x1="0" y1="90" x2="360" y2="90" stroke="#1e293b" strokeWidth="0.8" />
          <line x1="180" y1="0" x2="180" y2="180" stroke="#1e293b" strokeWidth="0.8" />
          <line x1="0" y1="45" x2="360" y2="45" stroke="#0f172a" strokeWidth="0.6" />
          <line x1="0" y1="135" x2="360" y2="135" stroke="#0f172a" strokeWidth="0.6" />
          <line x1="90" y1="0" x2="90" y2="180" stroke="#0f172a" strokeWidth="0.6" />
          <line x1="270" y1="0" x2="270" y2="180" stroke="#0f172a" strokeWidth="0.6" />

          {events.map((event) => {
            const { x, y } = projectPoint(event.latitude, event.longitude);
            const isUnusual = Boolean(anomalyMap[event.id]?.length);
            const mag = event.magnitude ?? 1;
            const radius = Math.max(1.5, Math.min(7, mag * 0.95));

            return (
              <circle
                key={event.id}
                cx={x}
                cy={y}
                r={radius}
                fill={isUnusual ? '#f97316' : '#38bdf8'}
                fillOpacity={isUnusual ? 0.85 : 0.45}
                stroke={isUnusual ? '#fdba74' : 'none'}
                strokeWidth={isUnusual ? 0.6 : 0}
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
          <span>0° Equator / Prime Meridian</span>
          <span>180°E</span>
        </div>
      </div>

      <div className="mt-3 space-y-2">
        {topRegions.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-500">
            No regions match current filters
          </p>
        ) : (
          topRegions.map((item) => {
            const isSelected =
              normalizedQuery.length > 0 &&
              item.region.toLowerCase() === normalizedQuery;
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
                      {item.count} ({item.sharePct.toFixed(0)}%) · max M
                      {formatMagnitude(item.maxMagnitude)}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full ${
                        item.unusualCount > 0 ? 'bg-orange-400' : 'bg-sky-500'
                      }`}
                      style={{ width: `${Math.max(4, item.sharePct)}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}
