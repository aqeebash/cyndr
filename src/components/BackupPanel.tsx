import { Download, Upload } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react';
import {
  backupToUserData,
  createBackup,
  downloadBackup,
  mergeBackup,
  parseBackup,
  type BackupData,
} from '../lib/backup';
import type { Preferences } from '../lib/preferences';
import type { Snippet } from '../lib/snippets';

interface BackupPanelProps {
  preferences: Preferences;
  snippets: Snippet[];
  onImport: (data: { preferences: Preferences; snippets: Snippet[] }) => void;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Could not read that backup file.';
}

export function BackupPanel({ preferences, snippets, onImport }: BackupPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogTitleRef = useRef<HTMLHeadingElement>(null);
  const dialogId = useId();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<BackupData | null>(null);
  const [reading, setReading] = useState(false);

  useEffect(() => {
    if (pending) dialogTitleRef.current?.focus();
  }, [pending]);

  async function handleFile(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setError(null);
    setPending(null);
    setReading(true);

    try {
      setPending(parseBackup(await file.text()));
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setReading(false);
    }
  }

  function handleExport(): void {
    try {
      downloadBackup(createBackup(preferences, snippets));
      setError(null);
    } catch (cause) {
      setError(errorMessage(cause));
    }
  }

  function confirmImport(mode: 'merge' | 'replace'): void {
    if (!pending) return;

    onImport(
      mode === 'replace'
        ? backupToUserData(pending)
        : mergeBackup({ preferences, snippets }, pending),
    );
    setPending(null);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={handleExport}
        aria-label="Export user data"
        className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
      >
        <Download size={13} aria-hidden="true" />
        Export
      </button>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        aria-label="Import user data"
        className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
      >
        <Upload size={13} aria-hidden="true" />
        Import
      </button>
      <input
        ref={inputRef}
        type="file"
        accept=".json,application/json"
        aria-label="Backup JSON file"
        hidden
        onChange={handleFile}
      />

      {reading && (
        <p role="status" className="text-xs text-slate-500 dark:text-slate-400">
          Reading backup…
        </p>
      )}

      {error && (
        <p role="alert" className="text-xs font-medium text-red-700 dark:text-red-300">
          {error}
        </p>
      )}

      {pending && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onKeyDown={(event) => {
            if (event.key === 'Escape') setPending(null);
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={`${dialogId}-title`}
            aria-describedby={`${dialogId}-description`}
            className="max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-700 dark:bg-slate-900"
          >
            <h2
              id={`${dialogId}-title`}
              ref={dialogTitleRef}
              tabIndex={-1}
              className="text-base font-semibold text-slate-900 dark:text-slate-50"
            >
              Import backup
            </h2>
            <p
              id={`${dialogId}-description`}
              className="mt-2 text-sm text-slate-600 dark:text-slate-300"
            >
              This file contains {pending.preferences.favoriteTasks.length} favorite tasks,{' '}
              {pending.preferences.favoriteCommands.length} favorite commands, and{' '}
              {pending.snippets.length} user commands. Choose how to continue.
            </p>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              Merge adds missing data and keeps your current settings. Replace overwrites all
              favorites, preferences, and commands.
            </p>

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setPending(null)}
                className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => confirmImport('merge')}
                className="rounded-md border border-sky-600 px-3 py-1.5 text-sm font-medium text-sky-700 hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 dark:border-sky-500 dark:text-sky-200 dark:hover:bg-sky-950"
              >
                Merge
              </button>
              <button
                type="button"
                onClick={() => confirmImport('replace')}
                className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500"
              >
                Replace all
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
