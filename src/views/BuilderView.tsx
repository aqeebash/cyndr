import { Hammer, Plus, WandSparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CommandArgument, Manager, Pack, Task, Variant } from '../data/types';
import { Badge } from '../components/Badge';
import {
  CodeBlock,
  EmptyPanel,
  Field,
  inputClass,
  SectionCard,
} from '../components/DetailPrimitives';
import { VerificationBadge } from '../components/VerificationBadge';
import { buildCommand, builderBase, defaultBuilderValues, type BuilderValues } from '../lib/builder';
import { commandCollectionRef } from '../lib/collections';
import { SHELLS, type Shell } from '../lib/shell';
import { packIdForTask } from '../lib/packs';
import { search } from '../search';

export interface BuilderRequest {
  taskId: string;
  managerId: string;
  nonce: number;
}

interface BuilderViewProps {
  tasks: Task[];
  managers: Manager[];
  categories: import('../data/types').Category[];
  packs: Pack[];
  shell: Shell;
  query: string;
  request: BuilderRequest | null;
  onShellChange: (shell: Shell) => void;
  onAddToCollection: (ref: string, title: string) => void;
  onCreateTemplate: (command: string, title: string) => void;
}

interface Candidate {
  key: string;
  task: Task;
  variant: Variant;
  manager?: Manager;
  label: string;
}

function hasArguments(variant: Variant): boolean {
  return (variant.positionals?.length ?? 0) + (variant.options?.length ?? 0) > 0;
}

function argumentValue(
  argument: CommandArgument,
  values: BuilderValues,
): string | boolean {
  const value = values[argument.id];
  if (argument.valueType === 'boolean') return value === true;
  if (Array.isArray(value)) return value.join(', ');
  return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
}

/** Structured command generator. Values are quoted; nothing is ever executed. */
export function BuilderView({
  tasks,
  managers,
  categories,
  packs,
  shell,
  query,
  request,
  onShellChange,
  onAddToCollection,
  onCreateTemplate,
}: BuilderViewProps) {
  const managerById = useMemo(
    () => new Map(managers.map((manager) => [manager.id, manager])),
    [managers],
  );

  const candidates = useMemo<Candidate[]>(
    () =>
      tasks.flatMap((task) =>
        task.variants.filter(hasArguments).map((variant) => ({
          key: `${task.id}::${variant.manager}`,
          task,
          variant,
          manager: managerById.get(variant.manager),
          label: `${task.title} · ${managerById.get(variant.manager)?.name ?? variant.manager}`,
        })),
      ),
    [tasks, managerById],
  );
  const matchingTaskIds = useMemo(() => {
    if (!query.trim()) return null;
    const source = [...new Map(candidates.map((candidate) => [candidate.task.id, candidate.task])).values()];
    return new Set(search(query, { tasks: source, categories }).map((task) => task.id));
  }, [query, candidates, categories]);
  const visibleCandidates = useMemo(
    () =>
      matchingTaskIds
        ? candidates.filter((candidate) => matchingTaskIds.has(candidate.task.id))
        : candidates,
    [candidates, matchingTaskIds],
  );
  const [selectedKey, setSelectedKey] = useState(
    () => (request ? `${request.taskId}::${request.managerId}` : candidates[0]?.key) ?? '',
  );
  const selected =
    visibleCandidates.find((candidate) => candidate.key === selectedKey) ??
    candidates.find((candidate) => candidate.key === selectedKey) ??
    candidates[0];
  const args = useMemo<CommandArgument[]>(
    () => [...(selected?.variant.positionals ?? []), ...(selected?.variant.options ?? [])],
    [selected],
  );
  const [values, setValues] = useState<BuilderValues>(() => defaultBuilderValues(args));

  function selectCandidate(key: string): void {
    setSelectedKey(key);
    const candidate = candidates.find((item) => item.key === key);
    if (candidate) {
      setValues(
        defaultBuilderValues([
          ...(candidate.variant.positionals ?? []),
          ...(candidate.variant.options ?? []),
        ]),
      );
    }
  }

  const result = useMemo(
    () =>
      buildCommand(
        builderBase(selected?.variant.command ?? ''),
        args,
        values,
        shell,
      ),
    [selected, args, values, shell],
  );
  const pack = selected ? packs.find((item) => item.id === packIdForTask(selected.task, categories)) : undefined;

  function setValue(id: string, value: string | boolean): void {
    setValues((current) => ({ ...current, [id]: value }));
  }

  if (candidates.length === 0) {
    return (
      <EmptyPanel title="No structured commands yet">
        The command builder needs bundled argument metadata. You can still copy complete commands
        from Browse.
      </EmptyPanel>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-4">
      <SectionCard
        title="Command source"
        description="Pick a bundled command with recorded arguments, then fill in the fields."
      >
        <div className="grid min-w-0 gap-3 lg:grid-cols-2">
          <Field label="Bundled command" hint={query.trim() ? 'Filtered by your search.' : undefined}>
            <select
              value={selected?.key ?? ''}
              onChange={(event) => selectCandidate(event.target.value)}
              aria-label="Bundled command for builder"
              className={inputClass}
            >
              {visibleCandidates.map((candidate) => (
                <option key={candidate.key} value={candidate.key}>
                  {candidate.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Target shell" hint="Values are quoted for this shell before copy.">
            <select
              value={shell}
              onChange={(event) => onShellChange(event.target.value as Shell)}
              aria-label="Builder target shell"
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

        {selected && (
          <div className="mt-4 flex min-w-0 flex-wrap items-center gap-2">
            <Badge tone="neutral">{pack?.name ?? 'Command'}</Badge>
            <VerificationBadge
              verification={selected.variant.verification}
              legacyVerified={selected.task.verified}
              legacyVerifiedOn={selected.task.verifiedOn}
              compact
            />
            {selected.variant.minVersion && (
              <Badge tone="warn">{selected.variant.minVersion}+</Badge>
            )}
          </div>
        )}
      </SectionCard>

      {selected && (
        <>
          <SectionCard
            title={selected.task.title}
            description={selected.task.description}
            actions={
              <span className="inline-flex items-center gap-1.5 text-count text-ink-3">
                <WandSparkles size={14} strokeWidth={1.75} aria-hidden="true" />
                Generated locally
              </span>
            }
          >
            <div className="grid min-w-0 gap-4 md:grid-cols-2">
              {args.map((argument) => {
                const value = argumentValue(argument, values);
                const inputId = `builder-${selected.key}-${argument.id}`;
                const describedBy = argument.description ? `${inputId}-hint` : undefined;
                return (
                  <div key={argument.id} className="min-w-0 rounded-row border border-line bg-bg p-3">
                    <Field label={argument.label} hint={argument.description} htmlFor={inputId}>
                      {argument.valueType === 'boolean' && argument.kind === 'flag' ? (
                        <label className="flex h-11 items-center gap-2 text-body text-ink">
                          <input
                            id={inputId}
                            type="checkbox"
                            checked={value === true}
                            onChange={(event) => setValue(argument.id, event.target.checked)}
                            aria-describedby={describedBy}
                            className="h-5 w-5 accent-accent"
                          />
                          <code className="font-mono text-body text-accent-ink">
                            {argument.token}
                          </code>
                        </label>
                      ) : argument.valueType === 'enum' && argument.acceptedValues?.length ? (
                        <select
                          id={inputId}
                          value={String(value)}
                          onChange={(event) => setValue(argument.id, event.target.value)}
                          aria-describedby={describedBy}
                          className={inputClass}
                        >
                          <option value="">Choose a value</option>
                          {argument.acceptedValues.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          id={inputId}
                          type={argument.valueType === 'number' ? 'number' : 'text'}
                          value={String(value)}
                          onChange={(event) => setValue(argument.id, event.target.value)}
                          placeholder={argument.placeholder ?? argument.token ?? '<value>'}
                          aria-describedby={describedBy}
                          className={inputClass}
                        />
                      )}
                    </Field>
                    <div className="mt-2 flex min-w-0 flex-wrap items-center gap-1.5">
                      {argument.token && <Badge tone="neutral">{argument.token}</Badge>}
                      {argument.required && <Badge tone="warn">required</Badge>}
                      {argument.repeatable && <Badge tone="neutral">repeatable</Badge>}
                      {argument.conflicts?.map((item) => (
                        <Badge key={`conflict-${item}`} tone="warn">
                          avoids {item}
                        </Badge>
                      ))}
                      {argument.requires?.map((item) => (
                        <Badge key={`requires-${item}`} tone="neutral">
                          needs {item}
                        </Badge>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </SectionCard>

          <SectionCard
            title="Generated command"
            description="Copy the exact string below, or save it as a template for later."
          >
            {result.command ? (
              <CodeBlock
                command={result.command}
                label="generated command"
                testId="builder-command"
                copyTestId="builder-copy"
              />
            ) : (
              <div className="rounded-row border border-warn bg-warn-soft p-3 text-body text-warn">
                Fill in the missing values to generate a command.
              </div>
            )}

            {result.issues.length > 0 && (
              <ul className="mt-3 list-disc space-y-1 pl-5 text-body text-warn" role="alert">
                {result.issues.map((issue) => (
                  <li key={`${issue.id}-${issue.message}`}>{issue.message}</li>
                ))}
              </ul>
            )}
            {result.warnings.length > 0 && (
              <ul className="mt-3 list-disc space-y-1 pl-5 text-body text-ink-2">
                {result.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}

            <div className="mt-4 flex min-w-0 flex-wrap gap-2">
              <button
                type="button"
                data-testid="builder-add-collection"
                onClick={() =>
                  onAddToCollection(
                    commandCollectionRef(selected.task.id, selected.variant.manager),
                    `${selected.task.title} · ${selected.manager?.name ?? selected.variant.manager}`,
                  )
                }
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-card px-3 text-chip font-medium text-ink-2 transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <Plus size={15} strokeWidth={1.75} aria-hidden="true" />
                Add to collection
              </button>
              {result.command && (
                <button
                  type="button"
                  data-testid="builder-save-template"
                  onClick={() => onCreateTemplate(result.command ?? '', selected.task.title)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-ink px-3 text-chip font-semibold text-on-solid transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  <Hammer size={15} strokeWidth={1.75} aria-hidden="true" />
                  Save as template
                </button>
              )}
            </div>
          </SectionCard>
        </>
      )}
    </div>
  );
}
