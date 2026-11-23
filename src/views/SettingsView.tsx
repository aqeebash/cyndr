import { Keyboard, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { BackupPanel } from '../components/BackupPanel';
import { Badge } from '../components/Badge';
import { EmptyPanel, Field, inputClass, SectionCard } from '../components/DetailPrimitives';
import { PwaControls } from '../components/PwaControls';
import type { Manager, Pack } from '../data/types';
import type { BackupExtras, UserData } from '../lib/backup';
import type { Preferences, VerifiedFilter } from '../lib/preferences';
import { SHELLS, type Shell } from '../lib/shell';
import type { SearchEntry } from '../lib/searchHistory';
import type { Snippet } from '../lib/snippets';

interface SettingsViewProps {
  preferences: Preferences;
  onPreferencesChange: (
    next: Preferences | ((current: Preferences) => Preferences),
  ) => void;
  managers: Manager[];
  packs: Pack[];
  activePackId: string;
  onSelectPack: (id: string) => void;
  shell: Shell;
  onShellChange: (shell: Shell) => void;
  searchHistory: SearchEntry[];
  usage: Record<string, number>;
  favorites: string[];
  snippets: Snippet[];
  backupExtras: BackupExtras;
  onClearHistory: () => void;
  onClearUsage: () => void;
  onImport: (data: UserData) => void;
}

const shortcuts = [
  { keys: '⌘/Ctrl + K', action: 'Focus search' },
  { keys: '/', action: 'Focus search when not typing' },
  { keys: 'Esc', action: 'Clear the focused search' },
  { keys: 'Alt + 1…9, 0', action: 'Jump between main views' },
  { keys: '↑ / ↓', action: 'Move between result rows in list view' },
];

/** Device-local settings, offline controls, backup and local history. */
export function SettingsView({
  preferences,
  onPreferencesChange,
  managers,
  packs,
  activePackId,
  onSelectPack,
  shell,
  onShellChange,
  searchHistory,
  usage,
  favorites,
  snippets,
  backupExtras,
  onClearHistory,
  onClearUsage,
  onImport,
}: SettingsViewProps) {
  const topUsage = useMemo(
    () =>
      Object.entries(usage)
        .sort((left, right) => right[1] - left[1])
        .slice(0, 12),
    [usage],
  );
  const managerName = useMemo(
    () => new Map(managers.map((manager) => [manager.id, manager.name])),
    [managers],
  );

  function togglePreferredManager(id: string): void {
    onPreferencesChange((current) => ({
      ...current,
      preferredManagers: current.preferredManagers.includes(id)
        ? current.preferredManagers.filter((item) => item !== id)
        : [...current.preferredManagers, id],
    }));
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-4">
      <SectionCard
        title="Command display"
        description="Preferences are stored on this device and included in backups."
      >
        <div className="grid min-w-0 gap-3 md:grid-cols-2">
          <Field label="Result layout">
            <select
              value={preferences.view}
              onChange={(event) =>
                onPreferencesChange((current) => ({
                  ...current,
                  view: event.target.value === 'list' ? 'list' : 'cards',
                }))
              }
              aria-label="Result layout"
              className={inputClass}
            >
              <option value="cards">Cards</option>
              <option value="list">Compact list</option>
            </select>
          </Field>
          <Field label="Verification filter">
            <select
              value={preferences.verifiedFilter}
              onChange={(event) =>
                onPreferencesChange((current) => ({
                  ...current,
                  verifiedFilter: event.target.value as VerifiedFilter,
                }))
              }
              aria-label="Verification filter"
              className={inputClass}
            >
              <option value="all">All commands</option>
              <option value="verified">Verified only</option>
              <option value="unverified">Unverified only</option>
            </select>
          </Field>
          <Field label="Active pack">
            <select
              value={activePackId}
              onChange={(event) => onSelectPack(event.target.value)}
              aria-label="Active pack"
              className={inputClass}
            >
              <option value="all">All packs</option>
              {packs.map((pack) => (
                <option key={pack.id} value={pack.id}>
                  {pack.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Shell for generated commands">
            <select
              value={shell}
              onChange={(event) => onShellChange(event.target.value as Shell)}
              aria-label="Shell for generated commands"
              className={inputClass}
            >
              {SHELLS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </SectionCard>

      <SectionCard
        title="Preferred managers"
        description="Selected managers are sorted first when a pack uses speed ordering."
      >
        <div className="grid max-h-72 min-w-0 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
          {managers.map((manager) => (
            <label
              key={manager.id}
              className="flex min-w-0 items-center gap-2 rounded-row border border-line bg-bg px-3 py-2 text-body text-ink"
            >
              <input
                type="checkbox"
                checked={preferences.preferredManagers.includes(manager.id)}
                onChange={() => togglePreferredManager(manager.id)}
                aria-label={`Prefer ${manager.name}`}
                className="h-4 w-4 shrink-0 accent-accent"
              />
              <span className="min-w-0 truncate">{manager.name}</span>
            </label>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="Local search history"
        description="Recent search terms boost matching locally. Nothing leaves this device."
        actions={
          searchHistory.length > 0 ? (
            <button
              type="button"
              data-testid="clear-history"
              onClick={onClearHistory}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-3 text-count text-ink-2 hover:text-warn focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              <Trash2 size={14} strokeWidth={1.75} aria-hidden="true" />
              Clear
            </button>
          ) : undefined
        }
      >
        {searchHistory.length === 0 ? (
          <p className="text-body text-ink-2">No searches recorded yet.</p>
        ) : (
          <div className="flex min-w-0 flex-wrap gap-1.5">
            {searchHistory.slice(0, 12).map((entry) => (
              <Badge key={entry.term} tone="neutral">
                {entry.term} · {entry.count}
              </Badge>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Recently used commands"
        description="A small ranking signal only; it never overrides exact matches."
        actions={
          topUsage.length > 0 ? (
            <button
              type="button"
              data-testid="clear-usage"
              onClick={onClearUsage}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-3 text-count text-ink-2 hover:text-warn focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              <Trash2 size={14} strokeWidth={1.75} aria-hidden="true" />
              Clear
            </button>
          ) : undefined
        }
      >
        {topUsage.length === 0 ? (
          <p className="text-body text-ink-2">No command usage recorded yet.</p>
        ) : (
          <div className="flex min-w-0 flex-wrap gap-1.5">
            {topUsage.map(([id, count]) => (
              <Badge key={id} tone="neutral">
                {managerName.get(id) ?? id} · {count}
              </Badge>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard title="Backup & restore" description="Version 3 includes templates, collections, workflows and local history.">
        <BackupPanel
          preferences={preferences}
          favorites={favorites}
          snippets={snippets}
          extras={backupExtras}
          onImport={onImport}
        />
        <p className="mt-2 text-count text-ink-2">
          The same full backup is available in the favorites panel. Restore offers merge or replace.
        </p>
      </SectionCard>

      <SectionCard title="Offline & install">
        <PwaControls />
        <p className="mt-3 text-body text-ink-2">
          Command data, fonts and icons ship with the app. Documentation links open only when you
          select them. There is no analytics or telemetry.
        </p>
      </SectionCard>

      <SectionCard title="Keyboard shortcuts">
        <ul className="grid min-w-0 gap-2 sm:grid-cols-2">
          {shortcuts.map((shortcut) => (
            <li
              key={shortcut.keys}
              className="flex min-w-0 items-center gap-2 rounded-row border border-line bg-bg px-3 py-2 text-body text-ink-2"
            >
              <Keyboard size={14} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />
              <kbd className="font-mono text-body text-ink">{shortcut.keys}</kbd>
              <span className="min-w-0">{shortcut.action}</span>
            </li>
          ))}
        </ul>
      </SectionCard>

      {managers.length === 0 && (
        <EmptyPanel title="No managers in this pack">Choose another pack to see preferences.</EmptyPanel>
      )}
    </div>
  );
}
