# Seismic Monitor

Client-side earthquake monitoring dashboard powered by the USGS 24-hour GeoJSON feed (`all_day.geojson`). Shows live global activity, detects unusual patterns (strong magnitudes, shallow ruptures, 6-hour spatial swarms, tsunami flags), and maps active alert levels to response steps.

## Setup

Requires Node 20+ and npm.

```bash
npm install
npm run dev
```

Optional environment variable:

- `VITE_USGS_FEED_URL` — override the default USGS GeoJSON feed endpoint (`all_day.geojson`).

Scripts:

- `npm run dev` — start Vite dev server
- `npm run build` — run `tsc -b` and build production chunks
- `npm test` — run Vitest suite (API client, polling hook, domain logic, UI components)
- `npm run lint` — run Oxlint

## Architecture

```
USGS Feed (all_day.geojson / VITE_USGS_FEED_URL)
       │
       ▼
  src/api/usgs.ts                 fetch + AbortController + timeout + memory/localStorage cache
       │
       ▼
  src/hooks/
    ├── useEarthquakes.ts         60s polling, stale tracking (>90s or refresh failure)
    └── useDashboardParams.ts     URL query-string sync for shareable filters & sort state
       │
       ▼
  src/lib/
    ├── constants.ts              feed config, anomaly thresholds, UI limits, alert playbook
    ├── theme.ts                  centralized severity, anomaly, alert, and chart tokens
    ├── anomalies.ts              severity classification, 6h Haversine clustering, alerts
    ├── queries.ts                buckets, 24h timeline, regions, filters, pagination
    └── format.ts                 region extraction, magnitude/depth/relative-time formatting
       │
       ▼
  src/components/
    ├── HeaderBar                 status indicator, last sync clock, manual refresh
    ├── StatCards                 24h count, peak magnitude, latest event, unusual count
    ├── AlertBanner               live/stale status, anomaly filter pills, flagged events
    ├── MagnitudeChart + charts/  severity gradient bars, 24h area/bar cadence, depth scatter
    ├── RegionList                coordinate scatter with peak beacon + clickable region bars
    ├── ActionCards               guidance checklist per alert level
    ├── Filters                   region search, magnitude presets, anomaly selector
    └── EventTable + table/       keyboard-accessible sortable table, pagination, inspector
```

## Decisions

- **URL-synced filter & sort state**: `useDashboardParams` persists active magnitude, search, anomaly, and sort parameters in the query string so views are shareable and survive reloads.
- **Vendor code-splitting**: `vite.config.ts` isolates `react` and `recharts`/`d3` into separate cacheable vendor chunks, keeping the main application chunk under 25 KB gzipped.
- **Separated configuration, theme, and domain logic**: Thresholds, polling intervals, and alert copy live in `src/lib/constants.ts` and `src/lib/theme.ts`, while pure analysis (`anomalies.ts`) and view aggregations (`queries.ts`) sit outside React.
- **Stale-safe client cache**: `fetchEarthquakes` maintains a 45-second fresh cache in memory and `localStorage`. When a 60-second poll fails, the hook retains the last valid dataset, marks it `Stale`, and surfaces a retry banner instead of blanking the UI.
- **Distance-based cluster detection**: USGS `place` strings vary across borders, so swarms are detected via Haversine distance (`>= 4` events within `50 km` and `6 hours`).

## Tradeoffs

- **Pairwise clustering on the client**: Scanning pairwise distances works easily for ~200–400 daily events, though a larger feed like `all_month.geojson` would need spatial grid bucketing or a Web Worker.
- **Numbered table pagination**: Showing 15, 25, or 50 rows per page keeps DOM size predictable during live updates while supporting automatic page jumping to any inspected event.
- **No basemap polygons**: The coordinate plot uses graticules without continent vectors to avoid shipping heavy map geometry.

## Next Steps

- Add a toggle for USGS `all_hour` and `all_week` feeds with separate cache entries.
- Add optional simplified TopoJSON landmass paths behind the coordinate plot.
