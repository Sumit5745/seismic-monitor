import { Globe2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { MAP_PRESET_ID, UI_LIMITS } from '../constants';
import { selectTopK } from '../lib/structures';
import type {
  AnomalyReason,
  EarthquakeEvent,
  MapPresetId,
  RegionSummary,
} from '../types/earthquake';
import { EpicenterMap } from './region/EpicenterMap';
import { RegionBars } from './region/RegionBars';

interface RegionListProps {
  events: EarthquakeEvent[];
  regions: RegionSummary[];
  anomalyMap: Record<string, AnomalyReason[]>;
  activeRegionQuery: string;
  onSelectRegion: (region: string) => void;
  onSelectEvent: (eventId: string) => void;
}

function compareRegions(a: RegionSummary, b: RegionSummary): number {
  if (a.count !== b.count) {
    return a.count - b.count;
  }
  return (a.maxMagnitude ?? -Infinity) - (b.maxMagnitude ?? -Infinity);
}

export function RegionList({
  events,
  regions,
  anomalyMap,
  activeRegionQuery,
  onSelectRegion,
  onSelectEvent,
}: RegionListProps) {
  const [mapPreset, setMapPreset] = useState<MapPresetId>(MAP_PRESET_ID.GLOBAL);
  const topRegions = useMemo(
    () => selectTopK(regions, UI_LIMITS.topRegionsShown, compareRegions),
    [regions],
  );
  const hasRegionFilter = activeRegionQuery.trim().length > 0;

  return (
    <section
      aria-label="Global seismic map and regional breakdown"
      className="overflow-hidden rounded-lg border border-zinc-800/90 bg-[#111114]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <EpicenterMap
            events={events}
            anomalyMap={anomalyMap}
            preset={mapPreset}
            onPresetChange={setMapPreset}
            onSelectEvent={onSelectEvent}
          />
        </div>

        <div className="flex flex-col justify-between border-t border-zinc-800/80 p-4 lg:col-span-4 lg:border-t-0 lg:border-l">
          <div>
            <div className="flex items-start justify-between gap-2 border-b border-zinc-800/80 pb-3">
              <div>
                <h2 className="text-xs font-semibold tracking-wide text-zinc-200 uppercase">
                  Active Seismic Zones
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500">
                  Click a region to filter feed & charts
                </p>
              </div>
              <Globe2
                className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500"
                aria-hidden="true"
              />
            </div>

            <div className="mt-3">
              <RegionBars
                regions={topRegions}
                activeRegionQuery={activeRegionQuery}
                onSelectRegion={onSelectRegion}
              />
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-zinc-800/80 pt-2.5 text-[11px] text-zinc-500">
            <span>
              Top {topRegions.length} of {regions.length} regions
            </span>
            {hasRegionFilter && (
              <button
                type="button"
                onClick={() => onSelectRegion('')}
                className="cursor-pointer font-medium text-sky-400 hover:text-sky-300"
              >
                Clear filter
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
