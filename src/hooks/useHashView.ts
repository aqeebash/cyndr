import { useCallback, useEffect, useState } from 'react';

export type AppView =
  | 'browse'
  | 'favorites'
  | 'mine'
  | 'flags'
  | 'builder'
  | 'templates'
  | 'collections'
  | 'workflows'
  | 'packs'
  | 'settings'
  | 'command';

export interface HashRoute {
  view: AppView;
  detailId?: string;
}

const VIEWS: AppView[] = [
  'browse',
  'favorites',
  'mine',
  'flags',
  'builder',
  'templates',
  'collections',
  'workflows',
  'packs',
  'settings',
  'command',
];

export function routeToHash(route: HashRoute): string {
  return route.view === 'command' && route.detailId
    ? `#/command/${route.detailId}`
    : `#/${route.view}`;
}

/** Tiny hash router: invalid hashes fall back to #/browse. */
export function viewFromHash(hash: string): HashRoute {
  const command = /^#\/command\/([a-z0-9-]+)$/.exec(hash);
  if (command) return { view: 'command', detailId: command[1] };

  const match = /^#\/([a-z-]+)$/.exec(hash);
  const view = match ? (match[1] as AppView) : 'browse';
  return VIEWS.includes(view) && view !== 'command' ? { view } : { view: 'browse' };
}

export function useHashView(): [HashRoute, (view: AppView, detailId?: string) => void] {
  const [route, setRoute] = useState<HashRoute>(() => viewFromHash(window.location.hash));

  useEffect(() => {
    const hash = routeToHash(route);
    if (window.location.hash !== hash) {
      window.location.hash = hash;
    }

    function handleHashChange(): void {
      setRoute(viewFromHash(window.location.hash));
    }

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [route]);

  const navigate = useCallback((view: AppView, detailId?: string) => {
    const next: HashRoute = { view, detailId };
    setRoute(next);
    const hash = routeToHash(next);
    if (window.location.hash !== hash) window.location.hash = hash;
  }, []);

  return [route, navigate];
}

export function isAppView(value: string): value is AppView {
  return VIEWS.some((candidate) => candidate === value);
}
