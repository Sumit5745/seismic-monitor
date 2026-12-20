import {
  ALERT_LEVEL,
  ANOMALY_REASON,
  ANOMALY_THRESHOLDS,
  SEVERITY_LEVEL,
} from '../constants';
import type {
  AlertLevel,
  AnomalyReason,
  SeverityLevel,
} from '../types/earthquake';
import { SEVERITY_RULES } from './seismic';

export interface SeverityStyle {
  label: string;
  rangeLabel: string;
  hex: string;
  pillClass: string;
  dotClass: string;
  textClass: string;
}

function getRangeLabel(level: SeverityLevel): string {
  return SEVERITY_RULES.find((rule) => rule.level === level)?.rangeLabel ?? '';
}

export const SEVERITY_THEME: Record<SeverityLevel, SeverityStyle> = {
  [SEVERITY_LEVEL.MINOR]: {
    label: 'Minor',
    rangeLabel: getRangeLabel(SEVERITY_LEVEL.MINOR),
    hex: '#71717a',
    pillClass: 'border-zinc-700/90 bg-zinc-800/70 text-zinc-300',
    dotClass: 'bg-zinc-400',
    textClass: 'text-zinc-300',
  },
  [SEVERITY_LEVEL.LIGHT]: {
    label: 'Light',
    rangeLabel: getRangeLabel(SEVERITY_LEVEL.LIGHT),
    hex: '#38bdf8',
    pillClass: 'border-sky-500/35 bg-sky-500/10 text-sky-300',
    dotClass: 'bg-sky-400',
    textClass: 'text-sky-400',
  },
  [SEVERITY_LEVEL.MODERATE]: {
    label: 'Moderate',
    rangeLabel: getRangeLabel(SEVERITY_LEVEL.MODERATE),
    hex: '#eab308',
    pillClass: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
    dotClass: 'bg-amber-400',
    textClass: 'text-amber-400',
  },
  [SEVERITY_LEVEL.STRONG]: {
    label: 'Strong',
    rangeLabel: getRangeLabel(SEVERITY_LEVEL.STRONG),
    hex: '#f97316',
    pillClass: 'border-orange-500/45 bg-orange-500/15 text-orange-300',
    dotClass: 'bg-orange-400',
    textClass: 'text-orange-400',
  },
  [SEVERITY_LEVEL.MAJOR]: {
    label: 'Major',
    rangeLabel: getRangeLabel(SEVERITY_LEVEL.MAJOR),
    hex: '#f43f5e',
    pillClass: 'border-rose-500/50 bg-rose-500/15 text-rose-200',
    dotClass: 'bg-rose-400',
    textClass: 'text-rose-400',
  },
};

export const ANOMALY_THEME: Record<
  AnomalyReason,
  { label: string; badgeClass: string }
> = {
  [ANOMALY_REASON.TSUNAMI]: {
    label: 'Tsunami',
    badgeClass: 'border-rose-500/50 bg-rose-500/15 text-rose-200',
  },
  [ANOMALY_REASON.STRONG]: {
    label: `M${ANOMALY_THRESHOLDS.strongMagnitude.toFixed(1)}+ Strong`,
    badgeClass: 'border-orange-500/45 bg-orange-500/15 text-orange-300',
  },
  [ANOMALY_REASON.SHALLOW]: {
    label: 'Shallow',
    badgeClass: 'border-amber-500/45 bg-amber-500/10 text-amber-300',
  },
  [ANOMALY_REASON.CLUSTER]: {
    label: 'Cluster',
    badgeClass: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
  },
};

export const ALERT_LEVEL_THEME: Record<
  AlertLevel,
  {
    accentBorder: string;
    activeCard: string;
    badge: string;
    dot: string;
    tag: string;
  }
> = {
  [ALERT_LEVEL.NORMAL]: {
    accentBorder: 'border-l-emerald-500',
    activeCard: 'border-emerald-500/45 bg-emerald-950/15',
    badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
    dot: 'bg-emerald-400',
    tag: 'text-emerald-300',
  },
  [ALERT_LEVEL.WATCH]: {
    accentBorder: 'border-l-amber-500',
    activeCard: 'border-amber-500/45 bg-amber-950/15',
    badge: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
    dot: 'bg-amber-400',
    tag: 'text-amber-300',
  },
  [ALERT_LEVEL.WARNING]: {
    accentBorder: 'border-l-orange-500',
    activeCard: 'border-orange-500/50 bg-orange-950/20',
    badge: 'bg-orange-500/15 text-orange-300 border-orange-500/40',
    dot: 'bg-orange-400',
    tag: 'text-orange-300',
  },
  [ALERT_LEVEL.CRITICAL]: {
    accentBorder: 'border-l-rose-500',
    activeCard: 'border-rose-500/60 bg-rose-950/20',
    badge: 'bg-rose-500/15 text-rose-200 border-rose-500/45',
    dot: 'bg-rose-400',
    tag: 'text-rose-300',
  },
};

export const CHART_COLORS = {
  standardBar: '#0ea5e9',
  unusualBar: '#f97316',
  shallowZoneFill: 'rgba(245, 158, 11, 0.08)',
  shallowZoneStroke: 'rgba(245, 158, 11, 0.35)',
  gridStroke: '#27272a',
  axisTick: '#71717a',
  cursorFill: 'rgba(255, 255, 255, 0.04)',
} as const;
