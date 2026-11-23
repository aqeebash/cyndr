import { Filter } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Flag } from '../data/types';
import {
  CodeBlock,
  EmptyPanel,
  Field,
  inputClass,
  MetaRows,
  NoteList,
} from '../components/DetailPrimitives';
import { VerificationBadge } from '../components/VerificationBadge';
import { searchFlags } from '../search';
import { versionCompatibility } from '../lib/versionCompat';

interface FlagsViewProps {
  flags: Flag[];
  query: string;
  packs: Array<{ id: string; name: string }>;
}

/** Independent flag index with plain-language explanations and verification metadata. */
export function FlagsView({ flags, query, packs }: FlagsViewProps) {
  const [packId, setPackId] = useState('');
  const [command, setCommand] = useState('');
  const [argumentType, setArgumentType] = useState('');

  const commands = useMemo(
    () => [...new Set(flags.flatMap((flag) => flag.commands))].sort(),
    [flags],
  );
  const filtered = useMemo(
    () =>
      searchFlags(query, { flags, pack: packId || undefined, command: command || undefined }).filter(
        (flag) => !argumentType || flag.argumentType === argumentType,
      ),
    [flags, query, packId, command, argumentType],
  );
  const hasFilters = Boolean(packId || command || argumentType || query.trim());

  return (
    <div className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-4">
      <section className="min-w-0 rounded-card border border-line bg-card p-4 shadow-card">
        <div className="flex min-w-0 items-center gap-2">
          <Filter size={16} strokeWidth={1.75} aria-hidden="true" className="text-ink-2" />
          <h2 className="text-card-title font-semibold text-ink">Narrow the flag index</h2>
        </div>
        <div className="mt-4 grid min-w-0 gap-3 sm:grid-cols-3">
          <Field label="Pack">
            <select
              value={packId}
              onChange={(event) => setPackId(event.target.value)}
              aria-label="Flag pack"
              className={inputClass}
            >
              <option value="">All packs</option>
              {packs.map((pack) => (
                <option key={pack.id} value={pack.id}>
                  {pack.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Command">
            <select
              value={command}
              onChange={(event) => setCommand(event.target.value)}
              aria-label="Flag command"
              className={inputClass}
            >
              <option value="">All commands</option>
              {commands.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Argument type">
            <select
              value={argumentType}
              onChange={(event) => setArgumentType(event.target.value)}
              aria-label="Flag argument type"
              className={inputClass}
            >
              <option value="">Any type</option>
              {['none', 'string', 'number', 'enum', 'list'].map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <p className="mt-3 text-body tabular-nums text-ink-2">
          {filtered.length} {filtered.length === 1 ? 'flag' : 'flags'}
          {hasFilters && ' matching your filters'}
        </p>
      </section>

      {filtered.length === 0 ? (
        <EmptyPanel title="No flags found">
          Try a different term, or clear the pack, command, and argument filters.
        </EmptyPanel>
      ) : (
        <div className="grid min-w-0 gap-4 lg:grid-cols-2">
          {filtered.map((flag) => {
            const token = flag.short ?? flag.long ?? flag.id;
            const compatibility = versionCompatibility(flag.version, '');
            return (
              <article
                key={flag.id}
                data-testid={`flag-${flag.id}`}
                className="flex min-w-0 flex-col gap-3 rounded-card border border-line bg-card p-4 shadow-card"
              >
                <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="break-words font-mono text-card-title text-accent-ink">{token}</h2>
                    {flag.short && flag.long && (
                      <p className="mt-0.5 break-words font-mono text-count text-ink-3">
                        {flag.long} · {flag.short}
                      </p>
                    )}
                  </div>
                  <VerificationBadge
                    verification={flag.verification}
                    compact
                    testId={`flag-verification-${flag.id}`}
                  />
                </div>

                <p className="text-body text-ink-2">{flag.description}</p>
                {flag.explanation && <p className="text-body text-ink-2">{flag.explanation}</p>}

                <MetaRows
                  rows={[
                    { label: 'Commands', value: flag.commands.join(', ') },
                    { label: 'Argument', value: flag.argumentType },
                    { label: 'Required', value: flag.optional ? 'No' : 'Yes' },
                    ...(flag.repeatable ? [{ label: 'Repeatable', value: 'Yes' }] : []),
                    ...(flag.defaultValue
                      ? [{ label: 'Default', value: flag.defaultValue }]
                      : []),
                    ...(flag.version?.lastVerified
                      ? [{ label: 'Last verified', value: flag.version.lastVerified }]
                      : []),
                    ...(flag.version?.introduced
                      ? [{ label: 'Introduced', value: flag.version.introduced }]
                      : []),
                  ]}
                />

                {flag.acceptedValues && flag.acceptedValues.length > 0 && (
                  <p className="text-count text-ink-3">
                    Accepted values: {flag.acceptedValues.join(', ')}
                  </p>
                )}

                {flag.example && (
                  <CodeBlock
                    command={flag.example}
                    label={`${token} example`}
                    copyTestId={`flag-copy-${flag.id}`}
                  />
                )}

                {flag.version?.deprecated && (
                  <p className="text-body font-medium text-warn">
                    Deprecated since {flag.version.deprecated}. {compatibility.detail}
                  </p>
                )}

                <NoteList
                  title="Pairs and conflicts"
                  items={[
                    ...(flag.requires ?? []).map((item) => `Requires: ${item}`),
                    ...(flag.conflicts ?? []).map((item) => `Conflicts with: ${item}`),
                  ]}
                  tone="warn"
                />

                {flag.source && (
                  <a
                    href={flag.source}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="break-all text-count text-accent-ink underline decoration-line underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                  >
                    Official reference
                  </a>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
