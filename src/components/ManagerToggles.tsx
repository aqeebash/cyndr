import { Pin } from 'lucide-react';
import type { Manager } from '../data/types';
import { ManagerMonogram } from './ManagerMonogram';

interface ManagerTogglesProps {
  managers: Manager[];
  selected: string[];
  onToggle: (id: string) => void;
  preferred: string[];
  onTogglePreferred: (id: string) => void;
}

export function ManagerToggles({
  managers,
  selected,
  onToggle,
  preferred,
  onTogglePreferred,
}: ManagerTogglesProps) {
  return (
    <section aria-labelledby="your-managers-heading" className="mt-6 border-t border-line pt-5">
      <h3 id="your-managers-heading" className="mb-2 text-section-label font-semibold text-ink-2">
        Your managers
      </h3>
      <ul className="space-y-1">
        {managers.map((manager) => {
          const active = selected.includes(manager.id);
          const pinned = preferred.includes(manager.id);

          return (
            <li key={manager.id} className="flex items-center gap-1">
              <button
                type="button"
                aria-label={`Show ${manager.name}`}
                aria-pressed={active}
                onClick={() => onToggle(manager.id)}
                className={`flex min-w-0 flex-1 items-center gap-2 rounded-row px-2 py-1.5 text-left text-body transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                  active ? 'bg-card font-semibold text-ink shadow-card' : 'text-ink-2 hover:bg-card'
                }`}
              >
                <ManagerMonogram manager={manager} managerId={manager.id} />
                <span className="min-w-0 flex-1 truncate">{manager.name}</span>
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 shrink-0 rounded-full ${active ? 'bg-accent' : 'bg-ink-2'}`}
                />
              </button>
              <button
                type="button"
                aria-label={`${pinned ? 'Unpin' : 'Pin'} ${manager.name}`}
                aria-pressed={pinned}
                title={`${pinned ? 'Unpin' : 'Pin'} ${manager.name}`}
                onClick={() => onTogglePreferred(manager.id)}
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                  pinned ? 'bg-accent-soft text-accent-ink' : 'text-ink-2 hover:bg-card hover:text-ink'
                }`}
              >
                <Pin size={14} strokeWidth={1.75} fill={pinned ? 'currentColor' : 'none'} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
