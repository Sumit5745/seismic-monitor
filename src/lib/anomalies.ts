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

const GRID_CELL_DEG = 0.5;
const KM_PER_DEGREE_LAT = 111.32;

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

function wrapLonCell(cellLon: number, totalLonCells: number): number {
  const mod = cellLon % totalLonCells;
  return mod < 0 ? mod + totalLonCells : mod;
}

function getGridCell(lat: number, lon: number): { latCell: number; lonCell: number } {
  const normalizedLon = ((lon + 180) % 360 + 360) % 360 - 180;
  const latCell = Math.floor((lat + 90) / GRID_CELL_DEG);
  const lonCell = Math.floor((normalizedLon + 180) / GRID_CELL_DEG);
  return { latCell, lonCell };
}

/**
 * Spatial-temporal DBSCAN connected-component clustering using a 2D spatial grid
 * hash and O(1)-dequeue BFS queue. Handles antimeridian (+/-180 deg) wrapping
 * and high-latitude meridian convergence.
 */
function findSpatialClusters(events: EarthquakeEvent[]): {
  clusters: ClusterGroup[];
  clusteredIds: Set<string>;
} {
  const totalLonCells = Math.round(360 / GRID_CELL_DEG);
  const totalLatCells = Math.round(180 / GRID_CELL_DEG);
  const grid = new Map<string, number[]>();

  for (let i = 0; i < events.length; i += 1) {
    const event = events[i];
    if (!event) {
      continue;
    }
    const { latCell, lonCell } = getGridCell(event.latitude, event.longitude);
    const key = `${latCell}:${lonCell}`;
    const bucket = grid.get(key);
    if (bucket) {
      bucket.push(i);
    } else {
      grid.set(key, [i]);
    }
  }

  const latCellRadius = Math.ceil(
    ANOMALY_THRESHOLDS.clusterRadiusKm / (KM_PER_DEGREE_LAT * GRID_CELL_DEG),
  );

  const queryNeighbors = (index: number): number[] => {
    const origin = events[index];
    if (!origin) {
      return [];
    }

    const { latCell, lonCell } = getGridCell(origin.latitude, origin.longitude);
    const cosLat = Math.max(
      0.1,
      Math.cos((origin.latitude * Math.PI) / 180),
    );
    const lonCellRadius = Math.min(
      Math.floor(totalLonCells / 2),
      Math.ceil(
        ANOMALY_THRESHOLDS.clusterRadiusKm /
          (KM_PER_DEGREE_LAT * cosLat * GRID_CELL_DEG),
      ),
    );

    const neighbors: number[] = [];
    for (let dLat = -latCellRadius; dLat <= latCellRadius; dLat += 1) {
      const targetLat = latCell + dLat;
      if (targetLat < 0 || targetLat > totalLatCells) {
        continue;
      }
      for (let dLon = -lonCellRadius; dLon <= lonCellRadius; dLon += 1) {
        const targetLon = wrapLonCell(lonCell + dLon, totalLonCells);
        const candidates = grid.get(`${targetLat}:${targetLon}`);
        if (!candidates) {
          continue;
        }
        for (const candidateIdx of candidates) {
          const candidate = events[candidateIdx];
          if (!candidate) {
            continue;
          }
          if (
            Math.abs(candidate.time - origin.time) <=
              ANOMALY_THRESHOLDS.clusterWindowMs &&
            haversineDistanceKm(
              origin.latitude,
              origin.longitude,
              candidate.latitude,
              candidate.longitude,
            ) <= ANOMALY_THRESHOLDS.clusterRadiusKm
          ) {
            neighbors.push(candidateIdx);
          }
        }
      }
    }

    return neighbors;
  };

  const visited = new Uint8Array(events.length);
  const clustered = new Uint8Array(events.length);
  const clusteredIds = new Set<string>();
  const clusters: ClusterGroup[] = [];

  for (let i = 0; i < events.length; i += 1) {
    if (visited[i]) {
      continue;
    }
    visited[i] = 1;

    const initialNeighbors = queryNeighbors(i);
    if (initialNeighbors.length < ANOMALY_THRESHOLDS.clusterMinEvents) {
      continue;
    }

    const componentIndices: number[] = [];
    const queue: number[] = [...initialNeighbors];
    const inQueue = new Set<number>(initialNeighbors);
    let head = 0;

    while (head < queue.length) {
      const currIdx = queue[head];
      head += 1;
      if (currIdx === undefined) {
        continue;
      }

      if (!visited[currIdx]) {
        visited[currIdx] = 1;
        const nextNeighbors = queryNeighbors(currIdx);
        if (nextNeighbors.length >= ANOMALY_THRESHOLDS.clusterMinEvents) {
          for (const neighborIdx of nextNeighbors) {
            if (!inQueue.has(neighborIdx)) {
              inQueue.add(neighborIdx);
              queue.push(neighborIdx);
            }
          }
        }
      }

      if (!clustered[currIdx]) {
        clustered[currIdx] = 1;
        componentIndices.push(currIdx);
      }
    }

    if (componentIndices.length < ANOMALY_THRESHOLDS.clusterMinEvents) {
      continue;
    }

    let latSum = 0;
    let lonSum = 0;
    let maxMagnitude = 0;
    const eventIds: string[] = [];
    let primaryRegion = 'Unknown';

    for (const memberIdx of componentIndices) {
      const member = events[memberIdx];
      if (!member) {
        continue;
      }
      if (eventIds.length === 0) {
        primaryRegion = member.region;
      }
      latSum += member.latitude;
      lonSum += member.longitude;
      if (member.magnitude !== null && member.magnitude > maxMagnitude) {
        maxMagnitude = member.magnitude;
        primaryRegion = member.region;
      }
      eventIds.push(member.id);
    }

    // Filter out sub-M2.5 background micro-swarm noise (e.g. routine geothermal activity)
    if (maxMagnitude < ANOMALY_THRESHOLDS.clusterMinMaxMagnitude) {
      continue;
    }

    for (const id of eventIds) {
      clusteredIds.add(id);
    }

    const anchorId = eventIds[0] ?? String(i);
    clusters.push({
      id: `cluster-${anchorId}`,
      region: primaryRegion,
      count: componentIndices.length,
      maxMagnitude,
      centroid: {
        lat: latSum / componentIndices.length,
        lon: lonSum / componentIndices.length,
      },
      eventIds,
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
