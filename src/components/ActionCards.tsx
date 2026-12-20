import { ShieldAlert } from 'lucide-react';
import type { ActionCard, AlertLevel } from '../lib/seismic';

interface ActionCardsProps {
  activeLevel: AlertLevel;
  cards: ActionCard[];
}

const CARD_STYLES: Record<
  AlertLevel,
  { activeBorder: string; dot: string; tag: string }
> = {
  normal: {
    activeBorder: 'border-emerald-500/60 bg-emerald-950/20',
    dot: 'bg-emerald-400',
    tag: 'text-emerald-300',
  },
  watch: {
    activeBorder: 'border-amber-500/60 bg-amber-950/20',
    dot: 'bg-amber-400',
    tag: 'text-amber-300',
  },
  warning: {
    activeBorder: 'border-orange-500/70 bg-orange-950/25',
    dot: 'bg-orange-400',
    tag: 'text-orange-300',
  },
  critical: {
    activeBorder: 'border-rose-500/80 bg-rose-950/30',
    dot: 'bg-rose-400',
    tag: 'text-rose-300',
  },
};

export function ActionCards({ activeLevel, cards }: ActionCardsProps) {
  return (
    <section aria-label="Response guidance by alert level" className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-slate-400" aria-hidden="true" />
          <h2 className="text-sm font-semibold tracking-wide text-slate-200 uppercase">
            Recommended Actions by Alert Level
          </h2>
        </div>
        <span className="text-xs text-slate-400">
          Current level highlighted
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const isActive = card.level === activeLevel;
          const style = CARD_STYLES[card.level];
          return (
            <article
              key={card.level}
              className={`rounded-xl border p-4 transition ${
                isActive
                  ? style.activeBorder
                  : 'border-slate-800/80 bg-slate-900/50 opacity-80 hover:opacity-100'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${style.dot}`}
                    aria-hidden="true"
                  />
                  <span className={`text-xs font-semibold uppercase ${style.tag}`}>
                    {card.label}
                  </span>
                </div>
                {isActive && (
                  <span className="rounded bg-slate-100/10 px-2 py-0.5 text-[11px] font-medium text-slate-100">
                    Active now
                  </span>
                )}
              </div>

              <h3 className="mt-2 text-sm font-semibold text-slate-100">
                {card.title}
              </h3>
              <p className="mt-1 text-xs text-slate-400">{card.trigger}</p>

              <ul className="mt-3 space-y-1.5 border-t border-slate-800/80 pt-3">
                {card.actions.map((step) => (
                  <li
                    key={step}
                    className="flex items-start gap-2 text-xs leading-relaxed text-slate-300"
                  >
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-slate-500" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>
    </section>
  );
}
