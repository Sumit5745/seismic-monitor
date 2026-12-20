import {
  ALERT_LEVEL_ORDER,
  ALERT_PLAYBOOK,
  SEVERITY_RULES,
} from '../config/seismic';
import {
  ALERT_LEVEL,
  ANOMALY_REASON,
  ANOMALY_THRESHOLDS,
  SEVERITY_LEVEL,
} from '../constants';
import type {
  AlertLevel,
  AlertSummary,
  AnomalyAnalysis,
  AnomalyReason,
  ClusterGroup,
  EarthquakeEvent,
  SeverityLevel,
  UnusualEvent,
} from '../types/earthquake';

const REASON_WEIGHT: Record<AnomalyReason, number> = {
  [ANOMALY_REASON.TSUNAMI]: 4,
  [ANOMALY_REASON.STRONG]: 3,
  [ANOMALY_REASON.SHALLOW]: 2,
  [ANOMALY_REASON.CLUSTER]: 1,
};

export function classifySeverity(magnitude: number | null): SeverityLevel {
  if (magnitude === null || !Number.isFinite(magnitude)) {
    return SEVERITY_LEVEL.MINOR;
  }

  for (const rule of SEVERITY_RULES) {
    const aboveMin = rule.minExclusive === null || magnitude >= rule.minExclusive;
    const belowMax = rule.maxExclusive === null || magnitude < rule.maxExclusive;
    if (aboveMin && belowMax) {
      return rule.level;
    }
  }

  return SEVERITY_LEVEL.MAJOR;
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
  if (reasons.includes(ANOMALY_REASON.TSUNAMI)) {
    labels.push('Tsunami flag active');
  }
  if (reasons.includes(ANOMALY_REASON.STRONG)) {
    const magText =
      event.magnitude !== null
        ? `M${event.magnitude.toFixed(1)}`
        : `M${ANOMALY_THRESHOLDS.strongMagnitude.toFixed(1)}+`;
    labels.push(`Strong event (${magText})`);
  }
  if (reasons.includes(ANOMALY_REASON.SHALLOW)) {
    labels.push(
      `Shallow depth (${event.depthKm.toFixed(1)} km) with M${ANOMALY_THRESHOLDS.shallowMinMagnitude.toFixed(1)}+`,
    );
  }
  if (reasons.includes(ANOMALY_REASON.CLUSTER)) {
    labels.push(`Part of localized ${ANOMALY_THRESHOLDS.clusterWindowHours}h swarm`);
  }
  return labels.join(' · ');
}

export function detectAnomalies(events: EarthquakeEvent[]): AnomalyAnalysis {
  const { clusters, clusteredIds } = findSpatialClusters(events);
  const anomalyMap: Record<string, AnomalyReason[]> = {};
  const unusualEvents: UnusualEvent[] = [];
  const reasonCounts: Record<AnomalyReason, number> = {
    [ANOMALY_REASON.TSUNAMI]: 0,
    [ANOMALY_REASON.STRONG]: 0,
    [ANOMALY_REASON.SHALLOW]: 0,
    [ANOMALY_REASON.CLUSTER]: 0,
  };

  for (const event of events) {
    const reasons: AnomalyReason[] = [];

    if (event.tsunami) {
      reasons.push(ANOMALY_REASON.TSUNAMI);
      reasonCounts[ANOMALY_REASON.TSUNAMI] += 1;
    }
    if (
      event.magnitude !== null &&
      event.magnitude >= ANOMALY_THRESHOLDS.strongMagnitude
    ) {
      reasons.push(ANOMALY_REASON.STRONG);
      reasonCounts[ANOMALY_REASON.STRONG] += 1;
    }
    if (
      event.depthKm <= ANOMALY_THRESHOLDS.shallowDepthKm &&
      event.magnitude !== null &&
      event.magnitude >= ANOMALY_THRESHOLDS.shallowMinMagnitude
    ) {
      reasons.push(ANOMALY_REASON.SHALLOW);
      reasonCounts[ANOMALY_REASON.SHALLOW] += 1;
    }
    if (clusteredIds.has(event.id)) {
      reasons.push(ANOMALY_REASON.CLUSTER);
      reasonCounts[ANOMALY_REASON.CLUSTER] += 1;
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
  const hasStrong = analysis.reasonCounts[ANOMALY_REASON.STRONG] > 0;
  const hasShallow = analysis.reasonCounts[ANOMALY_REASON.SHALLOW] > 0;
  const hasCluster = analysis.clusters.length > 0;

  let level: AlertLevel = ALERT_LEVEL.NORMAL;
  let headline = 'Background seismicity within expected range';
  let rationale = ALERT_PLAYBOOK[ALERT_LEVEL.NORMAL].trigger;

  if (hasTsunami || hasMajor) {
    level = ALERT_LEVEL.CRITICAL;
    headline = hasTsunami
      ? 'Tsunami advisory flag detected in live feed'
      : `Major M${(maxMagEvent?.magnitude ?? ANOMALY_THRESHOLDS.majorMagnitude).toFixed(1)} earthquake recorded`;
    rationale = hasTsunami
      ? 'USGS flagged at least one event with an active tsunami indicator. Follow coastal bulletins immediately.'
      : `Strongest rupture in ${maxMagEvent?.place ?? 'active zone'} crosses the M${ANOMALY_THRESHOLDS.majorMagnitude.toFixed(1)} critical threshold.`;
  } else if (hasStrong) {
    level = ALERT_LEVEL.WARNING;
    const strongCount = analysis.reasonCounts[ANOMALY_REASON.STRONG];
    headline = `${strongCount} strong earthquake${strongCount > 1 ? 's' : ''} (M${ANOMALY_THRESHOLDS.strongMagnitude.toFixed(1)}+) in the last 24h`;
    rationale = `Peak event at M${(maxMagEvent?.magnitude ?? ANOMALY_THRESHOLDS.strongMagnitude).toFixed(1)} near ${maxMagEvent?.place ?? 'unknown location'}.`;
  } else if (hasShallow || hasCluster) {
    level = ALERT_LEVEL.WATCH;
    const parts: string[] = [];
    if (hasCluster) {
      parts.push(
        `${analysis.clusters.length} localized cluster${analysis.clusters.length > 1 ? 's' : ''}`,
      );
    }
    if (hasShallow) {
      parts.push(
        `shallow M${ANOMALY_THRESHOLDS.shallowMinMagnitude.toFixed(1)}+ rupture activity`,
      );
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
