export const FEED_CONFIG = {
  endpoint:
    import.meta.env.VITE_USGS_FEED_URL ??
    'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson',
  cacheKey: 'seismic_monitor_usgs_all_day_v1',
  cacheFreshMs: 45_000,
  requestTimeoutMs: 12_000,
  pollIntervalMs: 60_000,
  staleThresholdMs: 90_000,
  clockTickMs: 15_000,
} as const;

export const ANOMALY_THRESHOLDS = {
  strongMagnitude: 5.0,
  majorMagnitude: 6.0,
  shallowDepthKm: 10,
  shallowMinMagnitude: 4.0,
  clusterRadiusKm: 50,
  clusterWindowMs: 6 * 60 * 60 * 1000,
  clusterMinEvents: 4,
  earthRadiusKm: 6371,
} as const;

export const UI_LIMITS = {
  defaultPageSize: 15,
  pageSizeOptions: [15, 25, 50] as const,
  topBannerAnomalies: 4,
  topRegionsShown: 5,
  timelineHours: 24,
} as const;

export type SeverityLevel = 'minor' | 'light' | 'moderate' | 'strong' | 'major';
export type AnomalyReason = 'strong' | 'shallow' | 'cluster' | 'tsunami';
export type AlertLevel = 'normal' | 'watch' | 'warning' | 'critical';

export interface ActionCard {
  level: AlertLevel;
  label: string;
  title: string;
  trigger: string;
  actions: readonly string[];
}

export const ALERT_PLAYBOOK: Record<AlertLevel, ActionCard> = {
  normal: {
    level: 'normal',
    label: 'Normal',
    title: 'Routine Monitoring',
    trigger: 'No M4.0+ shallow ruptures, swarms, or tsunami advisories.',
    actions: [
      'Keep emergency water, flashlight, and offline contacts accessible.',
      'Verify building gas shut-off wrench and heavy furniture anchors.',
      'Review local seismic notification settings on mobile devices.',
    ],
  },
  watch: {
    level: 'watch',
    label: 'Watch',
    title: 'Localized Swarm or Shallow Activity',
    trigger: '4+ events within 50 km in 6h, or shallow M4.0–M4.9 rupture.',
    actions: [
      'Monitor follow-up foreshocks or aftershocks in the flagged region.',
      'Secure fragile items on high shelves and keep shoes beside the bed.',
      'Confirm family check-in channels and nearest safe open staging area.',
    ],
  },
  warning: {
    level: 'warning',
    label: 'Warning',
    title: 'Strong Seismic Event (M5.0–M5.9)',
    trigger: 'Magnitude 5.0+ event detected with potential local shaking.',
    actions: [
      'Inspect walls, chimneys, and utility lines for cracks or gas odor.',
      'Expect noticeable aftershocks over the next 24–72 hours.',
      'Avoid unreinforced masonry buildings and follow local civil notices.',
    ],
  },
  critical: {
    level: 'critical',
    label: 'Critical',
    title: 'Major Quake (M6.0+) or Tsunami Flag',
    trigger: 'Tsunami advisory active or magnitude 6.0+ earthquake recorded.',
    actions: [
      'Coastal zones: move to higher ground immediately—do not wait for sirens.',
      'If shaking starts, Drop, Cover, and Hold On away from windows.',
      'Follow official NOAA/PTWC and USGS bulletins; keep roadways clear for responders.',
    ],
  },
};

export const ALERT_LEVEL_ORDER: readonly AlertLevel[] = [
  'normal',
  'watch',
  'warning',
  'critical',
];

export const US_STATE_ABBREVIATIONS: Record<string, string> = {
  AK: 'Alaska',
  AL: 'Alabama',
  AR: 'Arkansas',
  AZ: 'Arizona',
  CA: 'California',
  CO: 'Colorado',
  CT: 'Connecticut',
  DC: 'District of Columbia',
  DE: 'Delaware',
  FL: 'Florida',
  GA: 'Georgia',
  HI: 'Hawaii',
  IA: 'Iowa',
  ID: 'Idaho',
  IL: 'Illinois',
  IN: 'Indiana',
  KS: 'Kansas',
  KY: 'Kentucky',
  LA: 'Louisiana',
  MA: 'Massachusetts',
  MD: 'Maryland',
  ME: 'Maine',
  MI: 'Michigan',
  MN: 'Minnesota',
  MO: 'Missouri',
  MS: 'Mississippi',
  MT: 'Montana',
  NC: 'North Carolina',
  ND: 'North Dakota',
  NE: 'Nebraska',
  NH: 'New Hampshire',
  NJ: 'New Jersey',
  NM: 'New Mexico',
  NV: 'Nevada',
  NY: 'New York',
  OH: 'Ohio',
  OK: 'Oklahoma',
  OR: 'Oregon',
  PA: 'Pennsylvania',
  PR: 'Puerto Rico',
  RI: 'Rhode Island',
  SC: 'South Carolina',
  SD: 'South Dakota',
  TN: 'Tennessee',
  TX: 'Texas',
  UT: 'Utah',
  VA: 'Virginia',
  VI: 'U.S. Virgin Islands',
  VT: 'Vermont',
  WA: 'Washington',
  WI: 'Wisconsin',
  WV: 'West Virginia',
  WY: 'Wyoming',
};
