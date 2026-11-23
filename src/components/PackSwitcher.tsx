import type { Pack } from '../data/types';
import { ALL_PACKS_ID } from '../lib/packs';

interface PackSwitcherProps {
  packs: Pack[];
  activePackId: string;
  onSelect: (id: string) => void;
}

export function PackSwitcher({ packs, activePackId, onSelect }: PackSwitcherProps) {
  if (packs.length === 0) return null;

  return (
    <section className="mb-6">
      <label
        htmlFor="pack-select"
        className="mb-2 block text-section-label font-semibold text-ink-2"
      >
        Choose pack
      </label>
      <select
        id="pack-select"
        data-testid="pack-select"
        value={activePackId}
        onChange={(event) => onSelect(event.target.value)}
        className="w-full rounded-xl border border-line bg-card px-3 py-2 text-body text-ink shadow-card transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <option value={ALL_PACKS_ID}>All packs</option>
        {packs.map((pack) => (
          <option key={pack.id} value={pack.id}>
            {pack.name}
          </option>
        ))}
      </select>
    </section>
  );
}
