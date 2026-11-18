import type { Category, Manager } from '../data/types';
import { categoryIconElement } from '../lib/categoryIcons';
import { ManagerToggles } from './ManagerToggles';

interface CategorySidebarProps {
  categories: Category[];
  counts: Record<string, number>;
  allCount: number;
  selectedCategory: string | null;
  onSelect: (id: string | null) => void;
  managers: Manager[];
  selectedManagers: string[];
  onToggleManager: (id: string) => void;
  preferredManagers: string[];
  onTogglePreferred: (id: string) => void;
}

export function CategorySidebar({
  categories,
  counts,
  allCount,
  selectedCategory,
  onSelect,
  managers,
  selectedManagers,
  onToggleManager,
  preferredManagers,
  onTogglePreferred,
}: CategorySidebarProps) {
  const rowClass = (active: boolean): string =>
    `flex w-full items-center gap-2 rounded-full px-3 py-2 text-left text-body transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
      active
        ? 'border border-line bg-card font-semibold text-ink shadow-card'
        : 'border border-transparent text-ink-2 hover:bg-card'
    }`;

  return (
    <div className="flex h-full flex-col">
      <h2 className="mb-4 text-xl font-bold tracking-tight text-ink">Categories</h2>
      <nav aria-label="Categories" className="space-y-1">
        <button
          type="button"
          data-testid="category-all"
          onClick={() => onSelect(null)}
          aria-current={selectedCategory === null ? 'page' : undefined}
          className={rowClass(selectedCategory === null)}
        >
          <span className="min-w-0 flex-1">All</span>
          <span className="text-count tabular-nums text-ink-2">{allCount}</span>
        </button>

        {categories.map((category) => {
          const active = selectedCategory === category.id;

          return (
            <button
              key={category.id}
              type="button"
              data-testid={`category-${category.id}`}
              onClick={() => onSelect(category.id)}
              aria-current={active ? 'page' : undefined}
              title={category.name}
              className={rowClass(active)}
            >
              {categoryIconElement(category.icon)}
              <span className="min-w-0 flex-1 truncate">{category.name}</span>
              <span className="text-count tabular-nums text-ink-2">
                {counts[category.id] ?? 0}
              </span>
            </button>
          );
        })}
      </nav>

      <ManagerToggles
        managers={managers}
        selected={selectedManagers}
        onToggle={onToggleManager}
        preferred={preferredManagers}
        onTogglePreferred={onTogglePreferred}
      />
    </div>
  );
}
