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
  minor: {
    label: 'Minor',
    rangeLabel: getRangeLabel('minor'),
    hex: '#71717a',
    pillClass: 'border-zinc-700/90 bg-zinc-800/70 text-zinc-300',
    dotClass: 'bg-zinc-400',
    textClass: 'text-zinc-300',
  },
  light: {
    label: 'Light',
    rangeLabel: getRangeLabel('light'),
    hex: '#38bdf8',
    pillClass: 'border-sky-500/35 bg-sky-500/10 text-sky-300',
    dotClass: 'bg-sky-400',
    textClass: 'text-sky-400',
  },
  moderate: {
    label: 'Moderate',
    rangeLabel: getRangeLabel('moderate'),
    hex: '#eab308',
    pillClass: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
    dotClass: 'bg-amber-400',
    textClass: 'text-amber-400',
  },
  strong: {
    label: 'Strong',
    rangeLabel: getRangeLabel('strong'),
    hex: '#f97316',
    pillClass: 'border-orange-500/45 bg-orange-500/15 text-orange-300',
    dotClass: 'bg-orange-400',
    textClass: 'text-orange-400',
  },
  major: {
    label: 'Major',
    rangeLabel: getRangeLabel('major'),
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
  tsunami: {
    label: 'Tsunami',
    badgeClass: 'border-rose-500/50 bg-rose-500/15 text-rose-200',
  },
  strong: {
    label: 'M5.0+ Strong',
    badgeClass: 'border-orange-500/45 bg-orange-500/15 text-orange-300',
  },
  shallow: {
    label: 'Shallow',
    badgeClass: 'border-amber-500/45 bg-amber-500/10 text-amber-300',
  },
  cluster: {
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
  normal: {
    accentBorder: 'border-l-emerald-500',
    activeCard: 'border-emerald-500/45 bg-emerald-950/15',
    badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
    dot: 'bg-emerald-400',
    tag: 'text-emerald-300',
  },
  watch: {
    accentBorder: 'border-l-amber-500',
    activeCard: 'border-amber-500/45 bg-amber-950/15',
    badge: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
    dot: 'bg-amber-400',
    tag: 'text-amber-300',
  },
  warning: {
    accentBorder: 'border-l-orange-500',
    activeCard: 'border-orange-500/50 bg-orange-950/20',
    badge: 'bg-orange-500/15 text-orange-300 border-orange-500/40',
    dot: 'bg-orange-400',
    tag: 'text-orange-300',
  },
  critical: {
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
