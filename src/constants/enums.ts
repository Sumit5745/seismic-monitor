export const USGS_ALERT_LEVEL = {
  GREEN: 'green',
  YELLOW: 'yellow',
  ORANGE: 'orange',
  RED: 'red',
} as const;

export const SEVERITY_LEVEL = {
  MINOR: 'minor',
  LIGHT: 'light',
  MODERATE: 'moderate',
  STRONG: 'strong',
  MAJOR: 'major',
} as const;

export const ANOMALY_REASON = {
  TSUNAMI: 'tsunami',
  STRONG: 'strong',
  SHALLOW: 'shallow',
  CLUSTER: 'cluster',
} as const;

export const ALERT_LEVEL = {
  NORMAL: 'normal',
  WATCH: 'watch',
  WARNING: 'warning',
  CRITICAL: 'critical',
} as const;

export const FEED_SOURCE = {
  LIVE: 'live',
  CACHE: 'cache',
} as const;

export const SORT_FIELD = {
  TIME: 'time',
  MAGNITUDE: 'magnitude',
  DEPTH: 'depth',
  PLACE: 'place',
} as const;

export const SORT_DIRECTION = {
  ASC: 'asc',
  DESC: 'desc',
} as const;

export const ANOMALY_FILTER = {
  ALL: 'all',
  ANY: 'any',
  ...ANOMALY_REASON,
} as const;

export const MAP_PRESET_ID = {
  GLOBAL: 'global',
  PACIFIC: 'pacific',
  AMERICAS: 'americas',
  EMEA: 'emea',
} as const;

export const MAP_LAYER_MODE = {
  ALL: 'all',
  SIGNIFICANT: 'significant',
  FLAGGED: 'flagged',
} as const;

export const CHART_VIEW = {
  MAGNITUDE: 'magnitude',
  TIMELINE: 'timeline',
  DEPTH: 'depth',
} as const;

export const API_ERROR_CODE = {
  ABORTED: 'ABORTED',
  TIMEOUT: 'TIMEOUT',
  HTTP_ERROR: 'HTTP_ERROR',
  NETWORK: 'NETWORK',
  INVALID_PAYLOAD: 'INVALID_PAYLOAD',
} as const;
