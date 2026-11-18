import type { Manager } from '../data/types';

interface ManagerFilterProps {
  managers: Manager[];
  selected: string[];
  onToggle: (id: string) => void;
}

export function ManagerFilter({ managers, selected, onToggle }: ManagerFilterProps) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <span className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
        Managers
      </span>
      <div role="group" aria-label="Filter by manager" className="flex flex-wrap gap-1.5">
        {managers.map((manager) => {
          const active = selected.includes(manager.id);

          return (
            <button
              key={manager.id}
              type="button"
              aria-pressed={active}
              onClick={() => onToggle(manager.id)}
              className={`rounded-full border px-2.5 py-1 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
                active
                  ? 'border-sky-600 bg-sky-600 text-white dark:border-sky-500 dark:bg-sky-500'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {manager.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
