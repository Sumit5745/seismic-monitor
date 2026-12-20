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
      aria-label="Regional breakdown"
      className="flex h-full flex-col justify-between rounded-lg border border-zinc-800/90 bg-[#111114] p-4"
    >
      <div>
        <div className="flex min-h-[2.5rem] items-start justify-between gap-3">
          <div>
            <h2 className="text-xs font-semibold tracking-wide text-zinc-200 uppercase">
              Global Seismic Map & Regions
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              Live epicenters on Natural Earth projection · click a region to filter
            </p>
          </div>
          <Globe2 className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />
        </div>

        <EpicenterMap
          events={events}
          anomalyMap={anomalyMap}
          preset={mapPreset}
          onPresetChange={setMapPreset}
          onSelectEvent={onSelectEvent}
        />

        <RegionBars
          regions={topRegions}
          activeRegionQuery={activeRegionQuery}
          onSelectRegion={onSelectRegion}
        />
      </div>

      <div className="mt-3 flex min-h-[24px] items-center justify-between border-t border-zinc-800/80 pt-2.5 text-[11px] text-zinc-500">
        <span>
          Top {topRegions.length} of {regions.length} active regions
        </span>
        {hasRegionFilter && (
          <button
            type="button"
            onClick={() => onSelectRegion('')}
            className="cursor-pointer font-medium text-sky-400 hover:text-sky-300"
          >
            Clear region filter
          </button>
        )}
      </div>
    </section>
  );
}
