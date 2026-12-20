import type { EarthquakeEvent } from '../api/types';
import {
  ALERT_LEVEL_ORDER,
  ALERT_PLAYBOOK,
  ANOMALY_THRESHOLDS,
  type ActionCard,
  type AlertLevel,
  type AnomalyReason,
  type SeverityLevel,
} from './constants';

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

export interface AlertSummary {
  level: AlertLevel;
  headline: string;
  rationale: string;
  activeCard: ActionCard;
  allCards: ActionCard[];
}

const REASON_WEIGHT: Record<AnomalyReason, number> = {
  tsunami: 4,
  strong: 3,
  shallow: 2,
  cluster: 1,
};

export function classifySeverity(magnitude: number | null): SeverityLevel {
  if (magnitude === null || !Number.isFinite(magnitude) || magnitude < 2.5) {
    return 'minor';
  }
  if (magnitude < 4.5) {
    return 'light';
  }
  if (magnitude < ANOMALY_THRESHOLDS.strongMagnitude) {
    return 'moderate';
  }
  if (magnitude < ANOMALY_THRESHOLDS.majorMagnitude) {
    return 'strong';
  }
  return 'major';
}

export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return ANOMALY_THRESHOLDS.earthRadiusKm * c;
}

function findSpatialClusters(events: EarthquakeEvent[]): {
  clusters: ClusterGroup[];
  clusteredIds: Set<string>;
} {
  const sorted = [...events].sort((a, b) => b.time - a.time);
  const visited = new Set<string>();
  const clusteredIds = new Set<string>();
  const clusters: ClusterGroup[] = [];

  for (const seed of sorted) {
    if (visited.has(seed.id)) {
      continue;
    }

    const neighbors = sorted.filter(
      (candidate) =>
        Math.abs(candidate.time - seed.time) <= ANOMALY_THRESHOLDS.clusterWindowMs &&
        haversineDistanceKm(
          seed.latitude,
          seed.longitude,
          candidate.latitude,
          candidate.longitude,
        ) <= ANOMALY_THRESHOLDS.clusterRadiusKm,
    );

    if (neighbors.length < ANOMALY_THRESHOLDS.clusterMinEvents) {
      continue;
    }

    for (const member of neighbors) {
      visited.add(member.id);
      clusteredIds.add(member.id);
    }

    const latSum = neighbors.reduce((sum, item) => sum + item.latitude, 0);
    const lonSum = neighbors.reduce((sum, item) => sum + item.longitude, 0);
    const maxMagnitude = neighbors.reduce(
      (max, item) =>
        item.magnitude !== null && item.magnitude > max ? item.magnitude : max,
      0,
    );

    clusters.push({
      id: `cluster-${seed.id}`,
      region: seed.region,
      count: neighbors.length,
      maxMagnitude,
      centroid: {
        lat: latSum / neighbors.length,
        lon: lonSum / neighbors.length,
      },
      eventIds: neighbors.map((item) => item.id),
    });
  }

  clusters.sort((a, b) => b.count - a.count || b.maxMagnitude - a.maxMagnitude);
  return { clusters, clusteredIds };
}

function describeAnomalyReasons(
  event: EarthquakeEvent,
  reasons: AnomalyReason[],
): string {
  const labels: string[] = [];
  if (reasons.includes('tsunami')) {
    labels.push('Tsunami flag active');
  }
  if (reasons.includes('strong')) {
    const magText = event.magnitude !== null ? `M${event.magnitude.toFixed(1)}` : 'M5.0+';
    labels.push(`Strong event (${magText})`);
  }
  if (reasons.includes('shallow')) {
    labels.push(`Shallow depth (${event.depthKm.toFixed(1)} km) with M4.0+`);
  }
  if (reasons.includes('cluster')) {
    labels.push('Part of localized 6h swarm');
  }
  return labels.join(' · ');
}

export function detectAnomalies(events: EarthquakeEvent[]): AnomalyAnalysis {
  const { clusters, clusteredIds } = findSpatialClusters(events);
  const anomalyMap: Record<string, AnomalyReason[]> = {};
  const unusualEvents: UnusualEvent[] = [];
  const reasonCounts: Record<AnomalyReason, number> = {
    tsunami: 0,
    strong: 0,
    shallow: 0,
    cluster: 0,
  };

  for (const event of events) {
    const reasons: AnomalyReason[] = [];

    if (event.tsunami) {
      reasons.push('tsunami');
      reasonCounts.tsunami += 1;
    }
    if (
      event.magnitude !== null &&
      event.magnitude >= ANOMALY_THRESHOLDS.strongMagnitude
    ) {
      reasons.push('strong');
      reasonCounts.strong += 1;
    }
    if (
      event.depthKm <= ANOMALY_THRESHOLDS.shallowDepthKm &&
      event.magnitude !== null &&
      event.magnitude >= ANOMALY_THRESHOLDS.shallowMinMagnitude
    ) {
      reasons.push('shallow');
      reasonCounts.shallow += 1;
    }
    if (clusteredIds.has(event.id)) {
      reasons.push('cluster');
      reasonCounts.cluster += 1;
    }

    if (reasons.length > 0) {
      anomalyMap[event.id] = reasons;
      unusualEvents.push({
        event,
        reasons,
        summary: describeAnomalyReasons(event, reasons),
      });
    }
  }

  unusualEvents.sort((a, b) => {
    const scoreA = a.reasons.reduce((acc, r) => acc + REASON_WEIGHT[r], 0);
    const scoreB = b.reasons.reduce((acc, r) => acc + REASON_WEIGHT[r], 0);
    if (scoreB !== scoreA) {
      return scoreB - scoreA;
    }
    const magA = a.event.magnitude ?? -Infinity;
    const magB = b.event.magnitude ?? -Infinity;
    if (magB !== magA) {
      return magB - magA;
    }
    return b.event.time - a.event.time;
  });

  return { unusualEvents, clusters, anomalyMap, reasonCounts };
}

export function deriveAlertSummary(
  events: EarthquakeEvent[],
  analysis: AnomalyAnalysis,
): AlertSummary {
  const hasTsunami = events.some((event) => event.tsunami);
  const maxMagEvent = events.reduce<EarthquakeEvent | null>((best, curr) => {
    if (curr.magnitude === null) {
      return best;
    }
    if (!best || best.magnitude === null || curr.magnitude > best.magnitude) {
      return curr;
    }
    return best;
  }, null);

  const hasMajor =
    maxMagEvent !== null &&
    (maxMagEvent.magnitude ?? 0) >= ANOMALY_THRESHOLDS.majorMagnitude;
  const hasStrong = analysis.reasonCounts.strong > 0;
  const hasShallow = analysis.reasonCounts.shallow > 0;
  const hasCluster = analysis.clusters.length > 0;

  let level: AlertLevel = 'normal';
  let headline = 'Background seismicity within expected range';
  let rationale =
    'No M5.0+ earthquakes, shallow M4.0+ ruptures, dense 6h clusters, or tsunami advisories in the past 24 hours.';

  if (hasTsunami || hasMajor) {
    level = 'critical';
    headline = hasTsunami
      ? 'Tsunami advisory flag detected in live feed'
      : `Major M${(maxMagEvent?.magnitude ?? ANOMALY_THRESHOLDS.majorMagnitude).toFixed(1)} earthquake recorded`;
    rationale = hasTsunami
      ? 'USGS flagged at least one event with an active tsunami indicator. Follow coastal bulletins immediately.'
      : `Strongest rupture in ${maxMagEvent?.place ?? 'active zone'} crosses the M6.0 critical threshold.`;
  } else if (hasStrong) {
    level = 'warning';
    const strongCount = analysis.reasonCounts.strong;
    headline = `${strongCount} strong earthquake${strongCount > 1 ? 's' : ''} (M5.0+) in the last 24h`;
    rationale = `Peak event at M${(maxMagEvent?.magnitude ?? ANOMALY_THRESHOLDS.strongMagnitude).toFixed(1)} near ${maxMagEvent?.place ?? 'unknown location'}.`;
  } else if (hasShallow || hasCluster) {
    level = 'watch';
    const parts: string[] = [];
    if (hasCluster) {
      parts.push(
        `${analysis.clusters.length} localized cluster${analysis.clusters.length > 1 ? 's' : ''}`,
      );
    }
    if (hasShallow) {
      parts.push('shallow M4.0+ rupture activity');
    }
    headline = `Elevated seismic pattern: ${parts.join(' and ')}`;
    rationale =
      'Swarms or shallow moderate events warrant closer monitoring for escalating aftershocks.';
  }

  return {
    level,
    headline,
    rationale,
    activeCard: ALERT_PLAYBOOK[level],
    allCards: ALERT_LEVEL_ORDER.map((tier) => ALERT_PLAYBOOK[tier]),
  };
}
