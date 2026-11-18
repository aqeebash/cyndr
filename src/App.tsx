import { Menu } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { EmptyState } from './components/EmptyState';
import { ManagerFilter } from './components/ManagerFilter';
import { SearchBar } from './components/SearchBar';
import { Sidebar } from './components/Sidebar';
import { SpeedInfo } from './components/SpeedInfo';
import { TaskCard } from './components/TaskCard';
import { categories, getTasksByCategory, managers } from './data';
import { useDebouncedValue } from './hooks/useDebouncedValue';
import { search } from './search';

export default function App() {
  const [searchInput, setSearchInput] = useState('');
  const query = useDebouncedValue(searchInput, 100);
  const [selectedManagers, setSelectedManagers] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const taskCounts = useMemo(
    () =>
      Object.fromEntries(
        categories.map((category) => [category.id, getTasksByCategory(category.id).length]),
      ),
    [],
  );
  const results = useMemo(
    () => search(query, { managers: selectedManagers, category: selectedCategory ?? undefined }),
    [query, selectedManagers, selectedCategory],
  );

  const toggleManager = useCallback((id: string) => {
    setSelectedManagers((current) =>
      current.includes(id) ? current.filter((manager) => manager !== id) : [...current, id],
    );
  }, []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const clearFilters = useCallback(() => {
    setSearchInput('');
    setSelectedManagers([]);
    setSelectedCategory(null);
  }, []);

  return (
    <div className="min-h-screen bg-white font-sans text-slate-900 dark:bg-slate-950 dark:text-slate-50">
      <div className="flex min-h-screen">
        <Sidebar
          categories={categories}
          taskCounts={taskCounts}
          selectedCategory={selectedCategory}
          onSelect={setSelectedCategory}
          open={drawerOpen}
          onClose={closeDrawer}
        />

        <main className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open categories"
                className="rounded-md p-1 text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
              >
                <Menu size={20} aria-hidden="true" />
              </button>
              <h1 className="text-lg font-semibold tracking-tight">Cyndr</h1>
              <SpeedInfo />
            </div>

            <SearchBar value={searchInput} onValueChange={setSearchInput} />
            <ManagerFilter
              managers={managers}
              selected={selectedManagers}
              onToggle={toggleManager}
            />
          </header>

          <section className="px-4 py-5">
            <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
              {results.length} {results.length === 1 ? 'task' : 'tasks'}
            </p>
            {results.length === 0 ? (
              <EmptyState onClear={clearFilters} />
            ) : (
              <div className="grid gap-4">
                {results.map((task) => (
                  <TaskCard key={task.id} task={task} managers={managers} />
                ))}
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
