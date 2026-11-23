import {
  ArrowLeft,
  BookOpen,
  Hammer,
  Layers,
  Monitor,
  Plus,
  ShieldAlert,
  Star,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Manager, Task, Variant } from '../data/types';
import { commandCollectionRef } from '../lib/collections';
import { sortVariants } from '../search/ranking';
import { SHELLS, type Shell } from '../lib/shell';
import { versionCompatibility } from '../lib/versionCompat';
import { Badge } from './Badge';
import {
  CodeBlock,
  Field,
  inputClass,
  MetaRows,
  NoteList,
  SectionCard,
} from './DetailPrimitives';
import { VerificationBadge } from './VerificationBadge';

interface CommandDetailProps {
  task: Task;
  managers: Manager[];
  shell: Shell;
  ordering: 'speed' | 'listed';
  preferredManagers?: string[];
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  onAddToCollection?: (ref: string, title: string) => void;
  onBuild: (taskId: string, managerId: string) => void;
  onShellChange: (shell: Shell) => void;
  onBack: () => void;
}

const safetyTone = {
  'read-only': 'neutral',
  modifying: 'warn',
  destructive: 'warn',
} as const;

/** Full record view for one command: variants, flags, examples, version and proof. */
export function CommandDetail({
  task,
  managers,
  shell,
  ordering,
  preferredManagers = [],
  isFavorite = false,
  onToggleFavorite,
  onAddToCollection,
  onBuild,
  onShellChange,
  onBack,
}: CommandDetailProps) {
  const managerById = useMemo(
    () => new Map(managers.map((manager) => [manager.id, manager])),
    [managers],
  );
  const variants = useMemo(
    () => sortVariants(task.variants, managers, preferredManagers, ordering),
    [task.variants, managers, preferredManagers, ordering],
  );
  const [managerId, setManagerId] = useState(variants[0]?.manager ?? '');
  const [toolVersion, setToolVersion] = useState('');
  const variant: Variant | undefined =
    variants.find((candidate) => candidate.manager === managerId) ?? variants[0];
  const manager = variant ? managerById.get(variant.manager) : undefined;
  const compatibility = versionCompatibility(
    variant?.version ?? task.version,
    toolVersion,
    variant?.maxVerifiedVersion ?? task.verification?.verifiedOn,
  );
  const argumentsList = [
    ...(variant?.positionals ?? []),
    ...(variant?.options ?? []),
  ];
  const canBuild = argumentsList.length > 0;
  const docs = [...(task.docs ?? []), ...(variant?.docs ?? [])].filter(
    (value, index, all) => all.indexOf(value) === index,
  );
  const warnings = [
    ...(task.warnings ?? []),
    ...(variant?.warnings ?? []),
    ...(variant?.caveat ? [variant.caveat] : []),
  ];

  return (
    <div className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-4">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to commands"
          className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-card px-3 text-chip font-medium text-ink-2 transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <ArrowLeft size={15} strokeWidth={1.75} aria-hidden="true" />
          Back
        </button>
        {task.safety && (
          <Badge tone={safetyTone[task.safety]}>{task.safety}</Badge>
        )}
        {task.platforms?.map((platform) => (
          <Badge key={platform} tone="neutral">
            <Monitor size={12} strokeWidth={1.75} aria-hidden="true" />
            {platform}
          </Badge>
        ))}
        {onToggleFavorite && (
          <button
            type="button"
            data-testid={`detail-star-${task.id}`}
            aria-pressed={isFavorite}
            aria-label={isFavorite ? 'Remove task from favorites' : 'Add task to favorites'}
            onClick={onToggleFavorite}
            className={`ml-auto inline-flex h-10 items-center gap-1.5 rounded-full border px-3 text-chip font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
              isFavorite
                ? 'border-accent bg-accent-soft text-accent-ink'
                : 'border-line bg-card text-ink-2 hover:text-ink'
            }`}
          >
            <Star size={15} strokeWidth={1.75} aria-hidden="true" />
            {isFavorite ? 'Starred' : 'Star task'}
          </button>
        )}
      </div>

      <header className="min-w-0">
        <p className="text-section-label font-semibold uppercase tracking-wide text-ink-3">
          {task.name ?? 'Command reference'}
        </p>
        <h1 className="mt-1 text-page font-bold tracking-tight">{task.title}</h1>
        <p className="mt-2 max-w-3xl text-body text-ink-2">{task.description}</p>
      </header>

      <SectionCard title="Variants" description="Choose the tool, then copy the exact command.">
        <div className="flex min-w-0 flex-wrap gap-2">
          {variants.map((candidate) => (
            <button
              key={`${candidate.manager}-${candidate.id ?? ''}`}
              type="button"
              aria-pressed={candidate.manager === variant?.manager}
              onClick={() => setManagerId(candidate.manager)}
              className={`inline-flex h-10 max-w-full items-center gap-1.5 rounded-full border px-3 text-chip font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                candidate.manager === variant?.manager
                  ? 'border-accent bg-accent-soft text-accent-ink'
                  : 'border-line bg-bg text-ink-2 hover:text-ink'
              }`}
            >
              <span className="truncate">
                {managerById.get(candidate.manager)?.name ?? candidate.manager}
              </span>
              {candidate.minVersion && <Badge tone="neutral">{candidate.minVersion}+</Badge>}
            </button>
          ))}
        </div>

        {variant && (
          <div className="mt-4 flex min-w-0 flex-col gap-3">
            <CodeBlock
              command={variant.command}
              label={`${manager?.name ?? variant.manager} command`}
              testId="detail-command"
              copyTestId={`detail-copy-${variant.manager}`}
            />
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <Badge tone="neutral">
                <Layers size={12} strokeWidth={1.75} aria-hidden="true" />
                {manager?.name ?? variant.manager}
              </Badge>
              <VerificationBadge
                verification={variant.verification ?? task.verification}
                legacyVerified={task.verified}
                legacyVerifiedOn={task.verifiedOn}
                testId={`detail-verification-${variant.manager}`}
              />
              {canBuild && (
                <button
                  type="button"
                  data-testid="detail-build"
                  onClick={() => onBuild(task.id, variant.manager)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-ink px-3 text-chip font-semibold text-on-solid transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  <Hammer size={15} strokeWidth={1.75} aria-hidden="true" />
                  Open in builder
                </button>
              )}
              {onAddToCollection && (
                <button
                  type="button"
                  data-testid={`detail-add-collection-${variant.manager}`}
                  onClick={() =>
                    onAddToCollection(
                      commandCollectionRef(task.id, variant.manager),
                      `${task.title} · ${manager?.name ?? variant.manager}`,
                    )
                  }
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-card px-3 text-chip font-medium text-ink-2 transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  <Plus size={15} strokeWidth={1.75} aria-hidden="true" />
                  Add to collection
                </button>
              )}
            </div>

            <MetaRows
              rows={[
                ...(variant.title ? [{ label: 'Variant', value: variant.title }] : []),
                ...(variant.note ? [{ label: 'Note', value: variant.note }] : []),
                ...(variant.minVersion
                  ? [{ label: 'Minimum version', value: `${variant.minVersion}+` }]
                  : []),
                ...(variant.safety ? [{ label: 'Safety', value: variant.safety }] : []),
              ]}
            />

            {variant.notes && <p className="text-body text-ink-2">{variant.notes}</p>}
            {variant.explanation && (
              <p className="text-body text-ink-2">{variant.explanation}</p>
            )}
            {variant.syntax && (
              <div className="min-w-0">
                <p className="text-count font-semibold uppercase tracking-wide text-ink-3">
                  Syntax
                </p>
                <code className="mt-1 block break-words font-mono text-body text-ink">
                  {variant.syntax}
                </code>
              </div>
            )}
          </div>
        )}
      </SectionCard>

      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <SectionCard title="Arguments & flags" description="Recorded options for this variant.">
          {argumentsList.length === 0 ? (
            <p className="text-body text-ink-2">
              No structured flags are recorded for this variant. Copy the command above instead.
            </p>
          ) : (
            <div className="flex min-w-0 flex-col gap-2">
              {argumentsList.map((argument) => (
                <div
                  key={argument.id}
                  className="min-w-0 rounded-row border border-line bg-bg p-3"
                >
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <code className="font-mono text-body text-accent-ink">
                      {argument.token ?? argument.placeholder ?? argument.label}
                    </code>
                    <span className="text-body font-medium text-ink">{argument.label}</span>
                    <Badge tone="neutral">{argument.valueType}</Badge>
                    {argument.required && <Badge tone="warn">required</Badge>}
                    {argument.repeatable && <Badge tone="neutral">repeatable</Badge>}
                  </div>
                  {argument.description && (
                    <p className="mt-1.5 text-body text-ink-2">{argument.description}</p>
                  )}
                  {argument.acceptedValues && argument.acceptedValues.length > 0 && (
                    <p className="mt-1 text-count text-ink-3">
                      Values: {argument.acceptedValues.join(', ')}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard title="Version awareness" description="Check the syntax against your installed version.">
          <div className="grid min-w-0 gap-3">
            <Field label={`${manager?.name ?? 'Tool'} version`} hint="Local input only; nothing is executed.">
              <input
                type="text"
                value={toolVersion}
                onChange={(event) => setToolVersion(event.target.value)}
                placeholder="e.g. 2.45.0"
                aria-label="Installed tool version"
                className={inputClass}
              />
            </Field>
            <div
              className={`rounded-row border p-3 text-body ${
                compatibility.state === 'verified-selected'
                  ? 'border-accent bg-accent-soft text-accent-ink'
                  : compatibility.state === 'removed' ||
                      compatibility.state === 'deprecated' ||
                      compatibility.state === 'unsupported'
                    ? 'border-warn bg-warn-soft text-warn'
                    : 'border-line bg-bg text-ink-2'
              }`}
            >
              <p className="font-semibold">{compatibility.label}</p>
              <p className="mt-1">{compatibility.detail}</p>
            </div>
            <MetaRows
              rows={[
                ...(variant?.version?.introduced
                  ? [{ label: 'Introduced', value: variant.version.introduced }]
                  : []),
                ...(variant?.version?.deprecated
                  ? [{ label: 'Deprecated', value: variant.version.deprecated }]
                  : []),
                ...(variant?.version?.removed
                  ? [{ label: 'Removed', value: variant.version.removed }]
                  : []),
                ...(variant?.version?.lastVerified ?? task.version?.lastVerified
                  ? [
                      {
                        label: 'Last verified',
                        value:
                          variant?.version?.lastVerified ?? task.version?.lastVerified ?? '',
                      },
                    ]
                  : []),
                ...(variant?.version?.behavior
                  ? [{ label: 'Behavior', value: variant.version.behavior }]
                  : []),
              ]}
            />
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
      </div>

      {(task.examples?.length || variant?.examples?.length || variant?.exampleOutput) && (
        <SectionCard title="Examples" description="Provided by the bundled command data.">
          <div className="flex min-w-0 flex-col gap-3">
            {...(variant?.examples ?? task.examples ?? []).map((example, index) => (
              <div key={`${index}-${example.command}`} className="min-w-0">
                {example.description && (
                  <p className="mb-1.5 text-body text-ink-2">{example.description}</p>
                )}
                <CodeBlock
                  command={example.command}
                  label="example command"
                  copyTestId={`detail-copy-example-${index}`}
                />
              </div>
            ))}
            {variant?.exampleOutput && (
              <div className="min-w-0">
                <p className="text-count font-semibold uppercase tracking-wide text-ink-3">
                  Example output
                </p>
                <pre className="mt-1 overflow-x-auto rounded-row border border-line bg-bg p-3 font-mono text-body text-ink-2">
                  {variant.exampleOutput}
                </pre>
              </div>
            )}
          </div>
        </SectionCard>
      )}

      {(task.explanation || task.notes || variant?.related?.length) && (
        <SectionCard title="Notes">
          <div className="flex min-w-0 flex-col gap-3">
            {task.explanation && <p className="text-body text-ink-2">{task.explanation}</p>}
            {task.notes && <p className="text-body text-ink-2">{task.notes}</p>}
            {variant?.related && variant.related.length > 0 && (
              <MetaRows
                rows={[
                  {
                    label: 'Related command ids',
                    value: variant.related.join(', '),
                  },
                ]}
              />
            )}
          </div>
        </SectionCard>
      )}

      {warnings.length > 0 && (
        <SectionCard title="Before you run this">
          <NoteList title="Warnings" items={warnings} tone="warn" />
        </SectionCard>
      )}

      {docs.length > 0 && (
        <SectionCard title="Official references" description="Links open only when you choose them.">
          <ul className="flex min-w-0 flex-col gap-2">
            {docs.map((url) => (
              <li key={url} className="min-w-0">
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex max-w-full items-center gap-1.5 break-all text-body text-accent-ink underline decoration-line underline-offset-4 transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  <BookOpen size={14} strokeWidth={1.75} aria-hidden="true" />
                  {url}
                </a>
              </li>
            ))}
          </ul>
        </SectionCard>
      )}

      {!docs.length && (
        <p className="flex items-center gap-1.5 text-count text-ink-3">
          <ShieldAlert size={14} strokeWidth={1.75} aria-hidden="true" />
          No documentation links are recorded for this entry.
        </p>
      )}
    </div>
  );
}
