# Seismic Monitor

Client-side earthquake monitoring dashboard powered by the USGS 24-hour GeoJSON feed (`all_day.geojson`). Shows live global activity, detects unusual patterns (strong magnitudes, shallow ruptures, 6-hour spatial swarms, tsunami flags), and maps active alert levels to response steps.

## Setup

Requires Node 20+ and npm.

```bash
npm install
npm run dev
```

Optional environment variable (see `.env.example`):

- `VITE_USGS_FEED_URL` — override the default USGS GeoJSON feed endpoint (`all_day.geojson`).

Scripts:

- `npm run dev` — start Vite dev server
- `npm run typecheck` — run strict TypeScript check (`tsc -b`)
- `npm run lint` — run Oxlint (React, TypeScript, JSX-a11y rules)
- `npm test` — run Vitest suite (API, hooks, domain logic, UI components)
- `npm run build` — build production chunks
- `npm run check` — run `typecheck`, `lint`, `test`, and `build`

## Architecture

```
USGS Feed (all_day.geojson / VITE_USGS_FEED_URL)
       │
       ▼
  src/constants/
    ├── enums.ts                  as-const enum maps (severity, anomaly, alert, sort, API codes)
    ├── thresholds.ts             endpoints, timings, thresholds, UI limits, state codes
    └── index.ts                  constants barrel
  src/types/earthquake.ts         union types derived directly from src/constants/
  src/config/
    ├── seismic.ts                rules, bucket definitions, presets, playbook
    └── theme.ts                  severity, anomaly, alert, and chart color tokens
       │
       ▼
  src/api/
    ├── errors.ts                 EarthquakeApiError and error codes
    ├── types.ts                  USGS GeoJSON DTOs
    ├── mapper.ts                 payload validation and normalization
    ├── cache.ts                  memory and localStorage cache
    └── usgs.ts                   HTTP transport with AbortController & timeout
       │
       ▼
  src/hooks/
    ├── useEarthquakes.ts         visibility-aware 60s polling and stale fallback
    └── useDashboardParams.ts     URL query-string sync for filters & sort state
       │
       ▼
  src/lib/
    ├── anomalies.ts              severity rules, 6h Haversine clustering, alert summary
    ├── geo.ts                    Natural Earth TopoJSON projection & regional presets
    ├── queries.ts                buckets, 24h timeline, regions, filtering, pagination
    ├── format.ts                 region parsing, magnitude/depth/relative-time formatting
    └── seismic.ts                domain module exports
       │
       ▼
  src/components/
    ├── layout/HeaderBar          status indicator, clock, manual refresh
    ├── feedback/                 DashboardSkeleton, ErrorBoundary, FeedNotice
    ├── alerts/ActionCards        guidance checklist per alert level
    ├── charts/                   MagnitudeBarView, TimelineChartView, DepthScatterView
    ├── region/                   EpicenterMap (Natural Earth SVG), RegionBars
    ├── table/                    EventInspector, TablePagination
    ├── StatCards                 24h count, peak magnitude, latest event, unusual count
    ├── AlertBanner               live/stale status, anomaly filter pills, flagged events
    ├── MagnitudeChart            chart switcher & legend
    ├── RegionList                regional container
    ├── Filters                   region search, magnitude presets, anomaly selector
    └── EventTable                keyboard-accessible sortable table
```

## Decisions

- **Constants-driven type system (`src/constants/` -> `src/types/`)**: All enumerated values (`SEVERITY_LEVEL`, `ANOMALY_REASON`, `ALERT_LEVEL`, `SORT_FIELD`, `API_ERROR_CODE`, etc.) are defined once as `as const` objects in `src/constants/enums.ts`, and TypeScript union types in `src/types/earthquake.ts` derive from them directly.
- **Single source of truth (`src/config/`)**: All thresholds, severity bands, magnitude buckets, filter presets, playbook copy, and theme tokens live in `src/config/seismic.ts` and `src/config/theme.ts`. Updating one threshold updates detection rules, charts, badges, filters, and guidance copy consistently.
- **URL-synced filter & sort state**: `useDashboardParams` persists active magnitude, search, anomaly, and sort parameters in the query string so views are shareable and survive reloads.
- **Vendor code-splitting**: `vite.config.ts` isolates `react`, `recharts`/`d3`, and `d3-geo`/`world-atlas` into separate cacheable vendor chunks, keeping the main application chunk near 22 KB gzipped.
- **Self-contained Natural Earth cartography**: Using `d3-geo` (`geoNaturalEarth1`) with `world-atlas` 110m TopoJSON coastlines and country borders renders an accurate dark vector globe with `Global`, `Pacific Ring`, `Americas`, and `Eurasia` focus presets without external map tile latency or rate limits.
- **Stale-safe client cache**: `fetchEarthquakes` maintains a 45-second fresh cache in memory and `localStorage`. When a poll fails, `useEarthquakes` retains the last valid dataset, marks it `Stale`, and surfaces a retry banner instead of blanking the UI.
- **Distance-based cluster detection**: USGS `place` strings vary across borders, so swarms are detected via Haversine distance (`>= 4` events within `50 km` and `6 hours`).

## Tradeoffs

- **Pairwise clustering on the client**: Scanning pairwise distances works easily for ~200–400 daily events, though a larger feed like `all_month.geojson` would need spatial grid bucketing or a Web Worker.
- **Numbered table pagination**: Showing 15, 25, or 50 rows per page keeps DOM size predictable during live updates while supporting automatic page jumping to any inspected event.
- **Client-side TopoJSON detail**: 110m Natural Earth geometry balances crisp global coastlines with compact bundle weight; switching to 50m detail is a one-line import change in `src/lib/geo.ts`.

## Next Steps

- Add a toggle for USGS `all_hour` and `all_week` feeds with separate cache entries.
- Add tectonic plate boundary overlays onto the Natural Earth map layer.
