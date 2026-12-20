# Seismic Monitor

Live earthquake monitoring dashboard built on the USGS 24-hour GeoJSON feed (`all_day.geojson`). It surfaces current global activity, flags unusual seismic patterns, highlights anomalous events across charts and tables, and maps each alert level to concrete preparedness steps.

## Setup

Prerequisites: Node 20+ and npm.

```bash
npm install
npm run dev
```

Available scripts:

- `npm run dev` — start local Vite dev server
- `npm run build` — run TypeScript project check (`tsc -b`) and build production bundle
- `npm test` — run Vitest unit tests (`src/lib` and `src/api`)
- `npm run lint` — run Oxlint checks

## Architecture

```
USGS GeoJSON Feed (all_day.geojson)
        │
        ▼
  src/api/usgs.ts        fetch + AbortController + 12s timeout + localStorage/memory cache
        │
        ▼
  src/hooks/useEarthquakes.ts   60s polling, stale detection (>90s or failed refresh)
        │
        ▼
  src/lib/
    ├── seismic.ts       pure analysis: severity, 6h spatial clusters, anomalies,
    │                    hourly timeline, magnitude buckets, region breakdown, filters
    ├── severity.ts      centralized severity and anomaly color palette
    ├── worldLand.ts     simplified landmass polygons and equirectangular projection
    └── format.ts        region normalization, magnitude/depth/relative-time formatting
        │
        ▼
  src/components/
    ├── StatCards               24h count, strongest event, latest event, unusual count
    ├── AlertBanner             live/stale indicator, reason filter pills, anomaly cards
    ├── MagnitudeChart          Recharts distribution colored by severity band
    ├── ActivityTimelineChart   Recharts 24h hourly cadence (standard vs unusual)
    ├── RegionList              epicenter scatter plot + clickable region frequency bars
    ├── ActionCards             response checklist across Normal / Watch / Warning / Critical
    ├── Filters                 region search, magnitude presets, anomaly type selector
    └── EventTable              sortable table with highlighted unusual rows and USGS links
```

## Key Decisions

- **Pure domain layer (`src/lib/`)**: All anomaly detection, severity classification, clustering, timeline bucketing, filtering, and formatting live outside React components. Components remain focused on layout and interaction, and domain rules are tested directly in Vitest.
- **Centralized severity palette (`src/lib/severity.ts`)**: Magnitude severity bands (`minor`, `light`, `moderate`, `strong`, `major`) share one color mapping across `StatCards`, `MagnitudeChart`, `RegionList`, and `EventTable`.
- **Resilient client-side caching**: `fetchEarthquakes` maintains an in-memory and `localStorage` cache with a 45-second fresh window. If a scheduled 60-second poll fails or times out, the hook keeps the last valid dataset visible, marks it `Stale`, and surfaces a retry banner instead of clearing the dashboard.
- **Equirectangular SVG plot instead of a heavy map SDK**: Pulling in Leaflet or Mapbox adds tile dependencies, API keys, and bundle weight. A lightweight SVG coordinate plot paired with clickable regional breakdown bars answers "where is activity concentrated" without external map tiles failing offline.
- **Cluster detection via Haversine distance**: Grouping purely by the USGS `place` string misses cross-border swarms. Checking for 4 or more events within 50 km over a 6-hour window catches localized swarms regardless of naming differences.

## Tradeoffs

- **Client-side clustering complexity**: `findSpatialClusters` scans pairwise distances across the 24-hour feed. For typical USGS daily volumes (150–400 events), this runs in a few milliseconds, though a 30-day feed (`all_month.geojson`) would benefit from spatial grid indexing or a Web Worker.
- **Table cap at 100 rows**: Rendering the top 100 sorted/filtered rows keeps DOM updates fast during live polls. Adding virtualization would let users browse every micro-quake without pagination or caps.
- **No coastline basemap**: The SVG scatter plot draws latitude/longitude graticules rather than continental polygons to keep bundle size small; adding a simplified TopoJSON world outline later is straightforward.

## Next Steps

- Add a simplified world landmass SVG path layer behind the coordinate scatter plot.
- Support switching between USGS feed windows (`all_hour`, `all_day`, `all_week`) with separate cache keys.
- Add an event detail drawer showing felt reports (`cdi`/`mmi`), azimuthal gap, and direct link to the USGS ShakeMap when present.
- Persist user filter preferences in URL query parameters for shareable views.
