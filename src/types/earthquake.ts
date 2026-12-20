export type UsgsAlertLevel = 'green' | 'yellow' | 'orange' | 'red';

export type SeverityLevel = 'minor' | 'light' | 'moderate' | 'strong' | 'major';
export type AnomalyReason = 'strong' | 'shallow' | 'cluster' | 'tsunami';
export type AlertLevel = 'normal' | 'watch' | 'warning' | 'critical';

export interface EarthquakeEvent {
  id: string;
  magnitude: number | null;
  place: string;
  region: string;
  time: number;
  updated: number;
  url: string;
  felt: number | null;
  tsunami: boolean;
  usgsAlert: UsgsAlertLevel | null;
  status: string;
  significance: number;
  magType: string | null;
  longitude: number;
  latitude: number;
  depthKm: number;
}

export interface EarthquakeFeedResult {
  events: EarthquakeEvent[];
  generatedAt: number;
  fetchedAt: number;
  source: 'live' | 'cache';
}

export interface UnusualEvent {
  event: EarthquakeEvent;
  reasons: AnomalyReason[];
  summary: string;
}

export interface ClusterGroup {
  id: string;
  region: string;
  count: number;
  maxMagnitude: number;
  centroid: {
    lat: number;
    lon: number;
  };
  eventIds: string[];
}

export interface AnomalyAnalysis {
  unusualEvents: UnusualEvent[];
  clusters: ClusterGroup[];
  anomalyMap: Record<string, AnomalyReason[]>;
  reasonCounts: Record<AnomalyReason, number>;
}

export interface ActionCard {
  level: AlertLevel;
  label: string;
  title: string;
  trigger: string;
  actions: readonly string[];
}

export interface AlertSummary {
  level: AlertLevel;
  headline: string;
  rationale: string;
  activeCard: ActionCard;
  allCards: ActionCard[];
}

export interface MagnitudeBucket {
  range: string;
  label: string;
  severity: SeverityLevel;
  count: number;
  unusualCount: number;
}

export interface HourlyActivityPoint {
  hourLabel: string;
  count: number;
  unusualCount: number;
  maxMagnitude: number;
}

export interface RegionSummary {
  region: string;
  count: number;
  maxMagnitude: number | null;
  avgDepthKm: number;
  sharePct: number;
  unusualCount: number;
  centroidLat: number;
  centroidLon: number;
}

export type SortField = 'time' | 'magnitude' | 'depth' | 'place';
export type SortDirection = 'asc' | 'desc';
export type AnomalyFilter = 'all' | 'any' | AnomalyReason;

export interface EventFilters {
  minMagnitude: number;
  regionQuery: string;
  anomalyFilter: AnomalyFilter;
}

export interface EventSort {
  field: SortField;
  direction: SortDirection;
}
