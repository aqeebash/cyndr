import { Menu, Star } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { Category, Manager } from '../data/types';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { CategorySidebar } from './CategorySidebar';
import { Drawer } from './Drawer';
import { IconRail, type RailItem } from './IconRail';

interface AppShellProps {
  categories: Category[];
  counts: Record<string, number>;
  allCount: number;
  selectedCategory: string | null;
  onSelectCategory: (id: string | null) => void;
  managers: Manager[];
  selectedManagers: string[];
  onToggleManager: (id: string) => void;
  preferredManagers: string[];
  onTogglePreferred: (id: string) => void;
  activeNav: RailItem;
  onNavigate: (item: RailItem) => void;
  onLogoClick: () => void;
  title: string;
  search: ReactNode;
  actions: ReactNode;
  filters: ReactNode;
  viewSwitcher?: ReactNode;
  panelCount?: number;
  panelOpenRequest?: number;
  aside?: ReactNode;
  children: ReactNode;
}

export function AppShell({
  categories,
  counts,
  allCount,
  selectedCategory,
  onSelectCategory,
  managers,
  selectedManagers,
  onToggleManager,
  preferredManagers,
  onTogglePreferred,
  activeNav,
  onNavigate,
  onLogoClick,
  title,
  search,
  actions,
  filters,
  viewSwitcher,
  panelCount = 0,
  panelOpenRequest = 0,
  aside,
  children,
}: AppShellProps) {
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [localPanelRequest, setLocalPanelRequest] = useState(0);
  const [dismissedPanelRequest, setDismissedPanelRequest] = useState(0);
  const isNarrow = useMediaQuery('(max-width: 1099px)');
  const currentPanelRequest = Math.max(panelOpenRequest, localPanelRequest);
  const panelOpen = isNarrow && currentPanelRequest > dismissedPanelRequest;

  const sidebar = (
    <CategorySidebar
      categories={categories}
      counts={counts}
      allCount={allCount}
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
    <div className="flex h-dvh w-full overflow-hidden bg-bg font-sans text-ink">
      <div className="hidden w-[72px] shrink-0 panel:flex">
        <IconRail active={activeNav} onNavigate={onNavigate} onLogoClick={onLogoClick} />
      </div>

      <aside className="hidden w-[232px] shrink-0 overflow-y-auto border-r border-line bg-panel p-4 panel:block">
        {sidebar}
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <header className="px-3 pb-3 pt-3 panel:px-4 panel:pt-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                data-testid="menu-toggle"
                onClick={() => setCategoriesOpen(true)}
                aria-label="Open categories"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-card text-ink-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink panel:hidden"
              >
                <Menu size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
              <button
                type="button"
                data-testid="mobile-logo"
                onClick={onLogoClick}
                aria-label="Cyndr home"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-ink text-on-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink panel:hidden"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <path d="M9 5 4 12l5 7M15 5l5 7-5 7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <div className="hidden min-w-0 panel:block">
                <h1 className="truncate text-page font-bold tracking-tight">{title}</h1>
                <p className="mt-1 truncate text-subtitle text-ink-2">
                  Search by task. Every command is copy-ready.
                </p>
              </div>
            </div>
          </header>

          <div
            data-testid="sticky-filters"
            className="sticky top-0 z-10 border-b border-line bg-bg px-3 pb-3 pt-2 panel:px-4"
          >
            <div className="flex min-w-0 items-center gap-2">
              {search}
              {actions}
              {aside && (
                <button
                  type="button"
                  data-testid="panel-toggle"
                  onClick={() => setLocalPanelRequest((current) => current + 1)}
                  aria-label="Open favorites panel"
                  className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-line bg-card text-ink-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink wide:hidden"
                >
                  <Star size={18} strokeWidth={1.75} aria-hidden="true" />
                  {panelCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-count font-semibold text-on-solid">
                      {panelCount}
                    </span>
                  )}
                </button>
              )}
            </div>
            {viewSwitcher && <div className="mt-2 panel:hidden">{viewSwitcher}</div>}
            <div className="mt-2">{filters}</div>
          </div>

          <div className="px-3 pb-6 pt-4 panel:px-4">{children}</div>
        </div>
      </main>

      {aside && (
        <aside className="hidden w-[288px] shrink-0 overflow-y-auto border-l border-line bg-panel p-4 wide:block">
          {aside}
        </aside>
      )}

      <div className="panel:hidden">
        <Drawer
          open={categoriesOpen}
          onClose={() => setCategoriesOpen(false)}
          side="left"
          label="Categories"
        >
          {sidebar}
        </Drawer>
      </div>

      <div className="wide:hidden">
        <Drawer
          open={panelOpen}
          onClose={() => setDismissedPanelRequest(currentPanelRequest)}
          side="right"
          label="Favorites panel"
        >
          {aside}
        </Drawer>
      </div>
    </div>
  );
}
