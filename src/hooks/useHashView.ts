import { useCallback, useEffect, useState } from 'react';
import type { ViewMode } from '../lib/selectTasks';

const VALID_VIEWS: ViewMode[] = ['browse', 'favorites', 'mine'];

export function viewFromHash(hash: string): ViewMode {
  const match = /^#\/(browse|favorites|mine)$/.exec(hash);
  return match ? (match[1] as ViewMode) : 'browse';
}

/** Tiny hash router: invalid hashes fall back to #/browse. */
export function useHashView(): [ViewMode, (view: ViewMode) => void] {
  const [view, setView] = useState<ViewMode>(() => viewFromHash(window.location.hash));

  useEffect(() => {
    if (window.location.hash !== `#/${view}`) {
      window.location.hash = `/${view}`;
    }

    function handleHashChange(): void {
      setView(viewFromHash(window.location.hash));
    }

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [view]);

  const navigate = useCallback((next: ViewMode) => {
    setView(next);
    const hash = `#/${next}`;
    if (window.location.hash !== hash) window.location.hash = hash;
  }, []);

  return [view, navigate];
}

export function isViewMode(value: string): value is ViewMode {
  return VALID_VIEWS.some((candidate) => candidate === value);
}
