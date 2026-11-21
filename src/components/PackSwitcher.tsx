import type { Pack } from '../data/types';

interface PackSwitcherProps {
  packs: Pack[];
  activePackId: string;
  onSelect: (id: string) => void;
}

export function PackSwitcher({ packs, activePackId, onSelect }: PackSwitcherProps) {
  if (packs.length === 0) return null;

  return (
    <section aria-labelledby="pack-switcher-label" className="mb-6">
      <h3 id="pack-switcher-label" className="mb-2 text-section-label font-semibold text-ink-2">
        Pack
      </h3>
      <div role="radiogroup" aria-labelledby="pack-switcher-label" className="space-y-1">
        {packs.map((pack) => {
          const active = pack.id === activePackId;

          return (
            <button
              key={pack.id}
              type="button"
              role="radio"
              data-testid={`pack-${pack.id}`}
              aria-checked={active}
              title={pack.description}
              onClick={() => onSelect(pack.id)}
              className={`flex w-full items-center gap-2 rounded-full px-3 py-2 text-left text-body transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                active
                  ? 'border border-line bg-card font-semibold text-ink shadow-card'
                  : 'border border-transparent text-ink-2 hover:bg-card'
              }`}
            >
              <span className="min-w-0 flex-1 truncate">{pack.name}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
