import { Download, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

declare global {
  interface WindowEventMap {
    beforeinstallprompt: BeforeInstallPromptEvent;
  }
}

export function PwaControls() {
  const [needRefresh, setNeedRefresh] = useState(false);
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    let cancelled = false;
    let watchedWorker: ServiceWorker | null = null;
    let watchedRegistration: ServiceWorkerRegistration | null = null;

    function handleStateChange(): void {
      if (watchedWorker?.state === 'installed' && navigator.serviceWorker.controller) {
        setNeedRefresh(true);
      }
    }

    function handleUpdateFound(): void {
      const installing = watchedRegistration?.installing;
      if (!installing) return;

      watchedWorker = installing;
      installing.addEventListener('statechange', handleStateChange);
    }

    async function setup(): Promise<void> {
      const current =
        (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.ready);
      if (cancelled) return;

      watchedRegistration = current;
      setRegistration(current);

      if (current.waiting && navigator.serviceWorker.controller) setNeedRefresh(true);
      current.addEventListener('updatefound', handleUpdateFound);
    }

    void setup();

    return () => {
      cancelled = true;
      watchedWorker?.removeEventListener('statechange', handleStateChange);
      watchedRegistration?.removeEventListener('updatefound', handleUpdateFound);
    };
  }, []);

  useEffect(() => {
    function handleBeforeInstallPrompt(event: BeforeInstallPromptEvent): void {
      event.preventDefault();
      setInstallPrompt(event);
    }

    function handleInstalled(): void {
      setInstallPrompt(null);
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const handleInstall = useCallback(async () => {
    if (!installPrompt) return;

    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  }, [installPrompt]);

  const handleRefresh = useCallback(() => {
    if (!registration?.waiting) {
      setNeedRefresh(false);
      window.location.reload();
      return;
    }

    navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), {
      once: true,
    });
    registration.waiting.postMessage({ type: 'SKIP_WAITING' });
    setNeedRefresh(false);
  }, [registration]);

  return (
    <>
      {installPrompt && (
        <button
          type="button"
          onClick={() => void handleInstall()}
          aria-label="Install app"
          className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2 py-1 text-xs font-medium text-white hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
        >
          <Download size={13} aria-hidden="true" />
          Install
        </button>
      )}

      {needRefresh && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-lg dark:border-slate-700 dark:bg-slate-900"
        >
          <span className="font-medium text-slate-800 dark:text-slate-100">
            New version available — Refresh
          </span>
          <button
            type="button"
            onClick={handleRefresh}
            aria-label="Refresh to new version"
            className="inline-flex items-center gap-1 rounded-md bg-sky-600 px-2 py-1 text-xs font-medium text-white hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
          >
            <RefreshCw size={13} aria-hidden="true" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => setNeedRefresh(false)}
            aria-label="Dismiss update notification"
            className="rounded-md px-1.5 py-1 text-xs text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            Dismiss
          </button>
        </div>
      )}
    </>
  );
}
