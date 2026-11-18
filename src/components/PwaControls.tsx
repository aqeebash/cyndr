import { Download } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { isTauri } from '../lib/tauri';
import { Toast } from './Toast';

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
    if (isTauri() || !('serviceWorker' in navigator)) return;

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
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-ink bg-ink px-3 text-chip font-medium text-on-solid transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <Download size={13} aria-hidden="true" />
          Install
        </button>
      )}

      {needRefresh && (
        <Toast
          message="New version available — Refresh"
          actionLabel="Refresh to new version"
          onAction={handleRefresh}
          dismissLabel="Dismiss update notification"
          onDismiss={() => setNeedRefresh(false)}
        />
      )}
    </>
  );
}
