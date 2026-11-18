import { Menu, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import type { Category, Manager } from '../data/types';
import type { Theme } from '../lib/preferences';
import { CategorySidebar } from './CategorySidebar';
import { IconRail, type RailItem } from './IconRail';

interface AppShellProps {
  categories: Category[];
  taskCounts: Record<string, number>;
  selectedCategory: string | null;
  onSelectCategory: (id: string | null) => void;
  managers: Manager[];
  selectedManagers: string[];
  onToggleManager: (id: string) => void;
  preferredManagers: string[];
  onTogglePreferred: (id: string) => void;
  activeNav: RailItem;
  onNavigate: (item: RailItem) => void;
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
  title: string;
  search: ReactNode;
  actions: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
}

export function AppShell({
  categories,
  taskCounts,
  selectedCategory,
  onSelectCategory,
  managers,
  selectedManagers,
  onToggleManager,
  preferredManagers,
  onTogglePreferred,
  activeNav,
  onNavigate,
  theme,
  onThemeChange,
  title,
  search,
  actions,
  aside,
  children,
}: AppShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') setDrawerOpen(false);
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen]);

  const sidebar = (
    <CategorySidebar
      categories={categories}
      taskCounts={taskCounts}
      selectedCategory={selectedCategory}
      onSelect={onSelectCategory}
      managers={managers}
      selectedManagers={selectedManagers}
      onToggleManager={onToggleManager}
      preferredManagers={preferredManagers}
      onTogglePreferred={onTogglePreferred}
    />
  );

  return (
    <div className="min-h-screen bg-bg font-sans text-ink">
      <div className="mx-auto flex w-full max-w-[1800px] gap-4 p-4 panel:gap-5 panel:p-6">
        <div className="hidden panel:block">
          <IconRail
            active={activeNav}
            onNavigate={onNavigate}
            theme={theme}
            onThemeChange={onThemeChange}
          />
        </div>

        <aside className="sticky top-6 hidden h-[calc(100vh-3rem)] w-[260px] shrink-0 overflow-y-auto rounded-panel bg-panel p-5 wide:block">
          {sidebar}
        </aside>

        <main className="min-w-0 flex-1">
          <header className="mb-5 flex flex-col gap-3 wide:flex-row wide:items-center wide:justify-between">
            <div className="flex min-w-0 items-center gap-3 wide:block">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open categories"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-card text-ink transition-colors duration-150 hover:bg-panel focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink wide:hidden"
              >
                <Menu size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-on-solid panel:hidden">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                  <path d="M9 5 4 12l5 7M15 5l5 7-5 7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <div className="hidden wide:block">
                <h1 className="text-page font-bold tracking-tight">{title}</h1>
                <p className="mt-1 text-subtitle text-ink-2">
                  Search by task. Every command is copy-ready.
                </p>
              </div>
            </div>
            <div className="flex w-full items-center gap-2 wide:w-auto">
              {search}
              {actions}
            </div>
          </header>
          {children}
        </main>

        {aside && <aside className="hidden w-[300px] shrink-0 aside:block">{aside}</aside>}
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 wide:hidden">
          <button
            type="button"
            aria-label="Close categories overlay"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 h-full w-full bg-ink/40"
          />
          <div className="absolute inset-y-0 left-0 w-80 max-w-[85vw] overflow-y-auto rounded-r-panel bg-panel p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-card-title font-semibold">Cyndr</h2>
              <button
                type="button"
                aria-label="Close categories"
                autoFocus
                onClick={() => setDrawerOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-ink-2 hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <X size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
            {sidebar}
          </div>
        </div>
      )}
    </div>
  );
}
