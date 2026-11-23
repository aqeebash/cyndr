import { Download, Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import {
  assertBackupSize,
  backupToUserData,
  createBackup,
  downloadBackup,
  mergeBackup,
  parseBackup,
  type BackupData,
  type BackupExtras,
  type UserData,
} from '../lib/backup';
import type { Preferences } from '../lib/preferences';
import type { Snippet } from '../lib/snippets';
import { ImportDialog } from './ImportDialog';

interface BackupPanelProps {
  preferences: Preferences;
  favorites: string[];
  snippets: Snippet[];
  extras?: BackupExtras;
  onImport: (data: UserData) => void;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Could not read that backup file.';
}

const buttonClass =
  'inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-card px-3 text-chip font-medium text-ink-2 transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';

export function BackupPanel({
  preferences,
  favorites,
  snippets,
  extras = {},
  onImport,
}: BackupPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<BackupData | null>(null);
  const [reading, setReading] = useState(false);

  async function handleFile(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setError(null);
    setPending(null);
    setReading(true);

    try {
      assertBackupSize(file.size);
      setPending(parseBackup(await file.text()));
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setReading(false);
    }
  }

  function handleExport(): void {
    try {
      downloadBackup(createBackup(preferences, favorites, snippets, extras));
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
        : mergeBackup({ preferences, favorites, snippets, ...extras }, pending),
    );
    setPending(null);
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" data-testid="export" onClick={handleExport} aria-label="Export user data" className={buttonClass}>
          <Download size={15} strokeWidth={1.75} aria-hidden="true" />
          Export
        </button>
        <button
          type="button"
          data-testid="import"
          onClick={() => inputRef.current?.click()}
          aria-label="Import user data"
          className={buttonClass}
        >
          <Upload size={15} strokeWidth={1.75} aria-hidden="true" />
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
      </div>

      {reading && <p role="status" className="text-count text-ink-2">Reading backup…</p>}
      {error && <p role="alert" className="text-body font-medium text-warn">{error}</p>}
      {pending && (
        <ImportDialog
          pending={pending}
          onCancel={() => setPending(null)}
          onConfirm={confirmImport}
        />
      )}
    </div>
  );
}
