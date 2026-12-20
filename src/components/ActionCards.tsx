import { ShieldAlert } from 'lucide-react';
import type { ActionCard, AlertLevel } from '../lib/seismic';

interface ActionCardsProps {
  activeLevel: AlertLevel;
  cards: ActionCard[];
}

const CARD_STYLES: Record<
  AlertLevel,
  { activeContainer: string; dot: string; tag: string }
> = {
  normal: {
    activeContainer: 'border-emerald-500/45 bg-emerald-950/15',
    dot: 'bg-emerald-400',
    tag: 'text-emerald-300',
  },
  watch: {
    activeContainer: 'border-amber-500/45 bg-amber-950/15',
    dot: 'bg-amber-400',
    tag: 'text-amber-300',
  },
  warning: {
    activeContainer: 'border-orange-500/50 bg-orange-950/20',
    dot: 'bg-orange-400',
    tag: 'text-orange-300',
  },
  critical: {
    activeContainer: 'border-rose-500/60 bg-rose-950/20',
    dot: 'bg-rose-400',
    tag: 'text-rose-300',
  },
};

export function ActionCards({ activeLevel, cards }: ActionCardsProps) {
  return (
    <section aria-label="Response guidance by alert level" className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
          <h2 className="text-xs font-semibold tracking-wide text-zinc-200 uppercase">
            Response Playbook by Alert Level
          </h2>
        </div>
        <span className="text-xs text-zinc-500">
          Active tier highlighted
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const isActive = card.level === activeLevel;
          const style = CARD_STYLES[card.level];
          return (
            <article
              key={card.level}
              className={`rounded-lg border p-4 transition-all duration-150 ${
                isActive
                  ? style.activeContainer
                  : 'border-zinc-800/80 bg-[#111114] opacity-75 hover:opacity-100'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${style.dot}`}
                    aria-hidden="true"
                  />
                  <span className={`text-[11px] font-semibold uppercase ${style.tag}`}>
                    {card.label}
                  </span>
                </div>
                {isActive && (
                  <span className="rounded border border-zinc-700/80 bg-zinc-900 px-1.5 py-0.5 text-[10px] font-medium text-zinc-200">
                    Active
                  </span>
                )}
              </div>

              <h3 className="mt-2 text-sm font-medium text-zinc-100">
                {card.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                {card.trigger}
              </p>

              <ul className="mt-3 space-y-1.5 border-t border-zinc-800/80 pt-3">
                {card.actions.map((step) => (
                  <li
                    key={step}
                    className="flex items-start gap-2 text-xs leading-relaxed text-zinc-300"
                  >
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-zinc-600" />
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
