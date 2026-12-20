# Seismic Monitor

Client-side earthquake monitoring dashboard powered by the USGS 24-hour GeoJSON feed (`all_day.geojson`). Shows live global activity, detects unusual patterns (strong magnitudes, shallow ruptures, 6-hour spatial swarms, tsunami flags), and maps active alert levels to response steps.

## Setup

Requires Node 20+ and npm.

```bash
npm install
npm run dev
```

Scripts:

- `npm run dev` — start Vite dev server
- `npm run build` — run `tsc -b` and build production assets
- `npm test` — run Vitest suite
- `npm run lint` — run Oxlint

## Architecture

```
USGS Feed (all_day.geojson)
       │
       ▼
  src/api/usgs.ts            fetch + AbortController + 12s timeout + memory/localStorage cache
       │
       ▼
  src/hooks/useEarthquakes.ts  60s polling, stale tracking (>90s or refresh failure)
       │
       ▼
  src/lib/
    ├── seismic.ts           severity classification, 6h Haversine clustering,
    │                        anomaly flags, alert summary, buckets, timeline, filters
    ├── severity.ts          shared severity & anomaly color tokens
    └── format.ts            region extraction, magnitude/depth/relative-time formatting
       │
       ▼
  src/components/
    ├── StatCards            24h count, peak magnitude, latest event, unusual count
    ├── AlertBanner          live/stale status, anomaly filter pills, flagged event cards
    ├── MagnitudeChart       Recharts distribution (by severity) & 24h timeline toggle
    ├── RegionList           coordinate scatter plot + clickable region bars
    ├── ActionCards          guidance checklist per alert level
    ├── Filters              region search, magnitude presets, anomaly selector
    └── EventTable           sortable paginated table with inline event inspector
```

## Decisions

- **Pure domain functions (`src/lib/`)**: Keeping anomaly detection, clustering, bucketing, and sorting outside React lets components stay small and makes behavior straightforward to test in Vitest without mocking timers or DOM state.
- **Stale-safe client cache**: `fetchEarthquakes` keeps a 45-second fresh cache in memory and `localStorage`. When a 60-second poll fails, the hook retains the last valid dataset, marks it `Stale`, and exposes a retry banner instead of blanking the UI.
- **Lightweight SVG coordinate plot**: Rather than pulling in Leaflet or Mapbox tiles, `RegionList` plots epicenters directly in SVG alongside clickable regional counts. That keeps the bundle self-contained and resilient offline.
- **Distance-based cluster detection**: USGS `place` strings vary across borders, so swarms are detected via Haversine distance (`>= 4` events within `50 km` and `6 hours`).

## Tradeoffs

- **Pairwise clustering on the client**: Scanning pairwise distances works easily for ~200–400 daily events, though a larger feed like `all_month.geojson` would need spatial grid bucketing or a Web Worker.
- **Incremental table paging**: Showing 25 rows at a time with expand controls keeps DOM size predictable during live updates instead of rendering hundreds of rows on mount.
- **No basemap polygons**: The coordinate plot uses graticules without continent vectors to avoid shipping heavy map geometry.

## Next Steps

- Add a toggle for USGS `all_hour` and `all_week` feeds with separate cache entries.
- Add optional simplified TopoJSON landmass paths behind the coordinate plot.
- Sync active magnitude and region filters with URL query parameters.
