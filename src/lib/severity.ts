import type { AnomalyReason, SeverityLevel } from './seismic';

export interface SeverityMeta {
  label: string;
  rangeLabel: string;
  hex: string;
  pillClass: string;
  dotClass: string;
  textClass: string;
}

export const SEVERITY_META: Record<SeverityLevel, SeverityMeta> = {
  minor: {
    label: 'Minor',
    rangeLabel: '< 2.5',
    hex: '#71717a',
    pillClass: 'border-zinc-700/90 bg-zinc-800/70 text-zinc-300',
    dotClass: 'bg-zinc-400',
    textClass: 'text-zinc-300',
  },
  light: {
    label: 'Light',
    rangeLabel: '2.5–4.4',
    hex: '#38bdf8',
    pillClass: 'border-sky-500/35 bg-sky-500/10 text-sky-300',
    dotClass: 'bg-sky-400',
    textClass: 'text-sky-400',
  },
  moderate: {
    label: 'Moderate',
    rangeLabel: '4.5–4.9',
    hex: '#eab308',
    pillClass: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
    dotClass: 'bg-amber-400',
    textClass: 'text-amber-400',
  },
  strong: {
    label: 'Strong',
    rangeLabel: '5.0–5.9',
    hex: '#f97316',
    pillClass: 'border-orange-500/45 bg-orange-500/15 text-orange-300',
    dotClass: 'bg-orange-400',
    textClass: 'text-orange-400',
  },
  major: {
    label: 'Major',
    rangeLabel: '6.0+',
    hex: '#f43f5e',
    pillClass: 'border-rose-500/50 bg-rose-500/15 text-rose-200',
    dotClass: 'bg-rose-400',
    textClass: 'text-rose-400',
  },
};

export const ANOMALY_META: Record<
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
