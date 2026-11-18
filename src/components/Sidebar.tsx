import { X } from 'lucide-react';
import { useEffect } from 'react';
import type { Category } from '../data/types';
import { categoryIcon } from '../lib/categoryIcons';

interface CategoryListProps {
  categories: Category[];
  taskCounts: Record<string, number>;
  selectedCategory: string | null;
  onSelect: (id: string | null) => void;
}

interface SidebarProps extends CategoryListProps {
  open: boolean;
  onClose: () => void;
}

function CategoryList({ categories, taskCounts, selectedCategory, onSelect }: CategoryListProps) {
  const total = Object.values(taskCounts).reduce((sum, count) => sum + count, 0);

  return (
    <nav aria-label="Categories" className="space-y-1">
      <button
        type="button"
        onClick={() => onSelect(null)}
        aria-current={selectedCategory === null ? 'page' : undefined}
        className={`flex w-full items-center justify-between rounded-md px-2 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
          selectedCategory === null
            ? 'bg-sky-50 font-semibold text-sky-800 dark:bg-sky-950 dark:text-sky-200'
            : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
        }`}
      >
        <span>All tasks</span>
        <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">{total}</span>
      </button>

      {categories.map((category) => {
        const Icon = categoryIcon(category.icon);
        const active = selectedCategory === category.id;

        return (
          <button
            key={category.id}
            type="button"
            onClick={() => onSelect(category.id)}
            aria-current={active ? 'page' : undefined}
            className={`flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
              active
                ? 'bg-sky-50 font-semibold text-sky-800 dark:bg-sky-950 dark:text-sky-200'
                : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <Icon size={15} aria-hidden="true" className="shrink-0" />
            <span className="min-w-0 flex-1 truncate">{category.name}</span>
            <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {taskCounts[category.id] ?? 0}
            </span>
          </button>
        );
      })}
    </nav>
  );
}

export function Sidebar({
  categories,
  taskCounts,
  selectedCategory,
  onSelect,
  open,
  onClose,
}: SidebarProps) {
  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') onClose();
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-900/50 lg:block">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Categories
        </h2>
        <CategoryList
          categories={categories}
          taskCounts={taskCounts}
          selectedCategory={selectedCategory}
          onSelect={onSelect}
        />
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Close categories overlay"
            onClick={onClose}
            className="absolute inset-0 h-full w-full bg-slate-950/50"
          />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] overflow-y-auto border-r border-slate-200 bg-white p-4 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                Categories
              </h2>
              <button
                type="button"
                aria-label="Close categories"
                onClick={onClose}
                className="rounded p-1 text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <CategoryList
              categories={categories}
              taskCounts={taskCounts}
              selectedCategory={selectedCategory}
              onSelect={(id) => {
                onSelect(id);
                onClose();
              }}
            />
          </div>
        </div>
      )}
    </>
  );
}
