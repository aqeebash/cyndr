import { useEffect, useId, useRef } from 'react';
import type { BackupData } from '../lib/backup';

interface ImportDialogProps {
  pending: BackupData;
  onCancel: () => void;
  onConfirm: (mode: 'merge' | 'replace') => void;
}

export function ImportDialog({ pending, onCancel, onConfirm }: ImportDialogProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const dialogId = useId();

  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
      onKeyDown={(event) => {
        if (event.key === 'Escape') onCancel();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={`${dialogId}-title`}
        aria-describedby={`${dialogId}-description`}
        className="max-w-md rounded-card border border-line bg-card p-5 shadow-card"
      >
        <h2
          id={`${dialogId}-title`}
          ref={titleRef}
          tabIndex={-1}
          className="text-card-title font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          Import backup
        </h2>
        <p id={`${dialogId}-description`} className="mt-2 text-body text-ink-2">
          This file contains {pending.favorites.length} favorites, {pending.snippets.length} user
          commands, {pending.templates?.length ?? 0} templates,{' '}
          {pending.collections?.length ?? 0} collections and {pending.workflows?.length ?? 0}{' '}
          workflows. Choose how to continue.
        </p>
        <p className="mt-3 text-count text-ink-2">
          Merge adds missing data and keeps your current settings. Replace overwrites all favorites,
          preferences, and commands.
        </p>

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="h-10 rounded-full border border-line px-4 text-body font-medium text-ink transition-colors duration-150 hover:bg-panel focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm('merge')}
            className="h-10 rounded-full border border-line bg-panel px-4 text-body font-medium text-ink transition-colors duration-150 hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            Merge
          </button>
          <button
            type="button"
            onClick={() => onConfirm('replace')}
            className="h-10 rounded-full bg-warn px-4 text-body font-semibold text-on-solid transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            Replace all
          </button>
        </div>
      </div>
    </div>
  );
}
