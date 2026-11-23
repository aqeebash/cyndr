import { ArrowDown, ArrowUp, CopyPlus, Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '../components/Badge';
import {
  CodeBlock,
  EmptyPanel,
  Field,
  inputClass,
  NoteList,
  SectionCard,
  textareaClass,
} from '../components/DetailPrimitives';
import type { TemplateValues, TemplateVariable } from '../lib/templates';
import { SHELLS, type Shell } from '../lib/shell';
import {
  createWorkflow,
  duplicateWorkflow,
  moveWorkflowStep,
  previewWorkflow,
  updateWorkflow,
  workflowSchema,
  type Workflow,
  type WorkflowInput,
  type WorkflowStep,
} from '../lib/workflows';
import { searchNamed } from '../search';

interface WorkflowsViewProps {
  workflows: Workflow[];
  onWorkflowsChange: (
    next: Workflow[] | ((current: Workflow[]) => Workflow[]),
  ) => void;
  query: string;
  shell: Shell;
  onShellChange: (shell: Shell) => void;
  onNotice: (message: string) => void;
}

function newId(prefix: string): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function toForm(workflow?: Workflow): WorkflowInput {
  if (!workflow) {
    return {
      name: '',
      description: '',
      pack: '',
      steps: [],
      variables: [],
      tags: [],
      notes: undefined,
      warnings: [],
    };
  }
  return {
    name: workflow.name,
    description: workflow.description,
    pack: workflow.pack,
    steps: workflow.steps.map((step) => ({ ...step, dependsOn: [...(step.dependsOn ?? [])] })),
    variables: workflow.variables.map((variable) => ({ ...variable })),
    tags: [...workflow.tags],
    notes: workflow.notes,
    warnings: workflow.warnings ? [...workflow.warnings] : [],
  };
}

function parseList(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

/** Plan multi-step command sequences with locally rendered, shell-quoted variables. */
export function WorkflowsView({
  workflows,
  onWorkflowsChange,
  query,
  shell,
  onShellChange,
  onNotice,
}: WorkflowsViewProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<WorkflowInput>(() => toForm());
  const [values, setValues] = useState<TemplateValues>({});
  const [error, setError] = useState<string | null>(null);

  const visible = useMemo(
    () => searchNamed(workflows.map((workflow) => ({
      id: workflow.id,
      title: workflow.name,
      description: workflow.description ?? '',
      tags: workflow.tags,
    })), query).flatMap((item) => workflows.filter((workflow) => workflow.id === item.id)),
    [workflows, query],
  );
  const previewWorkflowRecord = useMemo<Workflow>(
    () => ({ id: 'preview', ...form, createdAt: '', updatedAt: '' }),
    [form],
  );
  const effectiveValues = useMemo<TemplateValues>(
    () =>
      Object.fromEntries(
        form.variables.map((variable) => [
          variable.name,
          values[variable.name] ?? variable.defaultValue ?? '',
        ]),
      ),
    [form.variables, values],
  );
  const preview = useMemo(
    () => previewWorkflow(previewWorkflowRecord, effectiveValues, shell),
    [previewWorkflowRecord, effectiveValues, shell],
  );

  function openEditor(workflow?: Workflow): void {
    setEditingId(workflow?.id ?? null);
    setForm(toForm(workflow));
    setValues({});
    setError(null);
  }

  function closeEditor(): void {
    setEditingId(null);
    setForm(toForm());
    setValues({});
    setError(null);
  }

  function updateStep(index: number, patch: Partial<WorkflowStep>): void {
    setForm((current) => ({
      ...current,
      steps: current.steps.map((step, position) =>
        position === index ? { ...step, ...patch } : step,
      ),
    }));
  }

  function updateVariable(index: number, patch: Partial<TemplateVariable>): void {
    setForm((current) => ({
      ...current,
      variables: current.variables.map((variable, position) =>
        position === index ? { ...variable, ...patch } : variable,
      ),
    }));
  }

  function save(): void {
    const candidate: Workflow = { id: editingId ?? 'preview', ...form, createdAt: '', updatedAt: '' };
    const result = workflowSchema.safeParse(candidate);
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? 'Check the workflow fields.');
      return;
    }

    const clean: WorkflowInput = {
      ...form,
      name: form.name.trim(),
      description: form.description?.trim() || undefined,
      pack: form.pack?.trim() || undefined,
      notes: form.notes?.trim() || undefined,
      tags: form.tags.map((tag) => tag.trim()).filter(Boolean),
      warnings: (form.warnings ?? []).map((warning) => warning.trim()).filter(Boolean),
    };

    if (editingId) {
      const existing = workflows.find((workflow) => workflow.id === editingId);
      if (!existing) return;
      onWorkflowsChange((current) =>
        current.map((workflow) =>
          workflow.id === editingId ? updateWorkflow(workflow, clean) : workflow,
        ),
      );
      onNotice('Workflow updated');
    } else {
      const created = createWorkflow(clean);
      onWorkflowsChange((current) => [created, ...current]);
      setEditingId(created.id);
      onNotice('Workflow created');
    }
    setError(null);
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-4">
      <section className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-card p-4 shadow-card">
        <div className="min-w-0">
          <h2 className="text-card-title font-semibold text-ink">Workflows</h2>
          <p className="mt-1 text-body text-ink-2">
            Build ordered command sequences with variables and warnings. Nothing is executed.
          </p>
        </div>
        <button
          type="button"
          data-testid="workflow-add"
          onClick={() => openEditor()}
          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-chip font-semibold text-on-solid transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
          New workflow
        </button>
      </section>

      {visible.length === 0 && !editingId && (
        <EmptyPanel title="No workflows yet">
          Create a sequence of commands from any pack; variables are substituted only in the preview.
        </EmptyPanel>
      )}

      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        {visible.map((workflow) => (
          <article
            key={workflow.id}
            data-testid={`workflow-${workflow.id}`}
            className="flex min-w-0 flex-col gap-3 rounded-card border border-line bg-card p-4 shadow-card"
          >
            <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="break-words text-card-title font-semibold text-ink">{workflow.name}</h3>
                {workflow.description && (
                  <p className="mt-1 text-body text-ink-2">{workflow.description}</p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  data-testid={`workflow-edit-${workflow.id}`}
                  aria-label={`Edit ${workflow.name}`}
                  onClick={() => openEditor(workflow)}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-bg text-ink-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  <Pencil size={15} strokeWidth={1.75} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  data-testid={`workflow-duplicate-${workflow.id}`}
                  aria-label={`Duplicate ${workflow.name}`}
                  onClick={() => {
                    const copy = duplicateWorkflow(workflow);
                    onWorkflowsChange((current) => [copy, ...current]);
                    onNotice('Workflow duplicated');
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-bg text-ink-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  <CopyPlus size={15} strokeWidth={1.75} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  data-testid={`workflow-delete-${workflow.id}`}
                  aria-label={`Delete ${workflow.name}`}
                  onClick={() => {
                    onWorkflowsChange((current) =>
                      current.filter((candidate) => candidate.id !== workflow.id),
                    );
                    if (editingId === workflow.id) closeEditor();
                    onNotice('Workflow deleted');
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-bg text-ink-2 hover:text-warn focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  <Trash2 size={15} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex min-w-0 flex-wrap gap-1.5">
              {workflow.pack && <Badge tone="neutral">{workflow.pack}</Badge>}
              <Badge tone="accent">{workflow.steps.length} steps</Badge>
              {workflow.tags.map((tag) => (
                <Badge key={tag} tone="neutral">
                  {tag}
                </Badge>
              ))}
            </div>

            <ol className="mt-1 flex min-w-0 flex-col gap-2">
              {workflow.steps.map((step, index) => (
                <li key={step.id} className="min-w-0 rounded-row border border-line bg-bg p-3">
                  <p className="text-body font-semibold text-ink">
                    {index + 1}. {step.title}
                  </p>
                  <code className="mt-1 block break-words font-mono text-body text-ink-2">
                    {step.command}
                  </code>
                  {step.warning && <p className="mt-1 text-body text-warn">{step.warning}</p>}
                </li>
              ))}
            </ol>

            {workflow.notes && <p className="text-body text-ink-2">{workflow.notes}</p>}
            {workflow.warnings && workflow.warnings.length > 0 && (
              <NoteList title="Warnings" items={workflow.warnings} tone="warn" />
            )}
          </article>
        ))}
      </div>

      {editingId && (
        <SectionCard title="Edit workflow" description="Steps are copied one at a time.">
          <div className="grid min-w-0 gap-3 md:grid-cols-2">
            <Field label="Name">
              <input
                data-testid="workflow-name"
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                aria-label="Workflow name"
                className={inputClass}
              />
            </Field>
            <Field label="Pack label" hint="Optional text label, not a filter.">
              <input
                value={form.pack ?? ''}
                onChange={(event) => setForm((current) => ({ ...current, pack: event.target.value }))}
                aria-label="Workflow pack label"
                className={inputClass}
              />
            </Field>
          </div>
          <div className="mt-3 grid min-w-0 gap-3 md:grid-cols-2">
            <Field label="Description">
              <input
                value={form.description ?? ''}
                onChange={(event) =>
                  setForm((current) => ({ ...current, description: event.target.value }))
                }
                aria-label="Workflow description"
                className={inputClass}
              />
            </Field>
            <Field label="Tags" hint="Separate with commas.">
              <input
                value={form.tags.join(', ')}
                onChange={(event) =>
                  setForm((current) => ({ ...current, tags: parseList(event.target.value) }))
                }
                aria-label="Workflow tags"
                className={inputClass}
              />
            </Field>
          </div>
          <div className="mt-3 grid min-w-0 gap-3 md:grid-cols-2">
            <Field label="Notes">
              <textarea
                value={form.notes ?? ''}
                onChange={(event) =>
                  setForm((current) => ({ ...current, notes: event.target.value }))
                }
                aria-label="Workflow notes"
                rows={2}
                className={textareaClass}
              />
            </Field>
            <Field label="Warnings" hint="Separate with commas.">
              <input
                value={(form.warnings ?? []).join(', ')}
                onChange={(event) =>
                  setForm((current) => ({ ...current, warnings: parseList(event.target.value) }))
                }
                aria-label="Workflow warnings"
                className={inputClass}
              />
            </Field>
          </div>

          <div className="mt-4 border-t border-line pt-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-section-label font-semibold text-ink-2">Variables</h3>
              <button
                type="button"
                data-testid="workflow-add-variable"
                onClick={() =>
                  setForm((current) => ({
                    ...current,
                    variables: [
                      ...current.variables,
                      {
                        name: `VAR${current.variables.length + 1}`,
                        label: `Variable ${current.variables.length + 1}`,
                        type: 'text',
                        required: true,
                      },
                    ],
                  }))
                }
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-3 text-count text-ink-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
                Add
              </button>
            </div>
            <div className="mt-3 grid min-w-0 gap-3 sm:grid-cols-2">
              {form.variables.map((variable, index) => (
                <div key={`${index}-${variable.name}`} className="grid min-w-0 gap-2 rounded-row border border-line bg-bg p-3">
                  <input
                    value={variable.name}
                    onChange={(event) => updateVariable(index, { name: event.target.value })}
                    aria-label={`Variable ${index + 1} name`}
                    className={inputClass}
                  />
                  <input
                    value={variable.label}
                    onChange={(event) => updateVariable(index, { label: event.target.value })}
                    aria-label={`Variable ${index + 1} label`}
                    className={inputClass}
                  />
                  <div className="flex min-w-0 flex-wrap gap-2">
                    <select
                      value={variable.type}
                      onChange={(event) =>
                        updateVariable(index, {
                          type: event.target.value as TemplateVariable['type'],
                        })
                      }
                      aria-label={`Variable ${index + 1} type`}
                      className="h-10 min-w-0 flex-1 rounded-xl border border-line bg-card px-2 text-body text-ink"
                    >
                      {['text', 'number', 'boolean', 'select'].map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                    <input
                      value={variable.defaultValue ?? ''}
                      onChange={(event) =>
                        updateVariable(index, { defaultValue: event.target.value })
                      }
                      aria-label={`Variable ${index + 1} default value`}
                      placeholder="Default"
                      className="h-10 min-w-0 flex-1 rounded-xl border border-line bg-card px-2 text-body text-ink"
                    />
                    <button
                      type="button"
                      aria-label={`Remove variable ${index + 1}`}
                      onClick={() =>
                        setForm((current) => ({
                          ...current,
                          variables: current.variables.filter((_, position) => position !== index),
                        }))
                      }
                      className="h-10 rounded-full border border-line px-3 text-count text-ink-2 hover:text-warn"
                    >
                      Remove
                    </button>
                  </div>
                  {variable.type === 'select' && (
                    <input
                      value={(variable.allowedValues ?? []).join(', ')}
                      onChange={(event) =>
                        updateVariable(index, { allowedValues: parseList(event.target.value) })
                      }
                      aria-label={`Variable ${index + 1} allowed values`}
                      placeholder="Allowed values, comma separated"
                      className={inputClass}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 border-t border-line pt-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-section-label font-semibold text-ink-2">Steps</h3>
              <button
                type="button"
                data-testid="workflow-add-step"
                onClick={() =>
                  setForm((current) => ({
                    ...current,
                    steps: [
                      ...current.steps,
                      { id: newId('step'), title: `Step ${current.steps.length + 1}`, command: '' },
                    ],
                  }))
                }
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-3 text-count text-ink-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
                Add step
              </button>
            </div>
            <div className="mt-3 flex min-w-0 flex-col gap-3">
              {form.steps.map((step, index) => (
                <div key={step.id} className="grid min-w-0 gap-2 rounded-row border border-line bg-bg p-3">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="text-count font-semibold text-ink-3">Step {index + 1}</span>
                    <button
                      type="button"
                      aria-label={`Move step ${index + 1} up`}
                      disabled={index === 0}
                      onClick={() =>
                        setForm((current) => ({
                          ...current,
                          steps: moveWorkflowStep(
                            { id: 'preview', ...current, createdAt: '', updatedAt: '' },
                            index,
                            -1,
                          ).steps,
                        }))
                      }
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-ink-2 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                    >
                      <ArrowUp size={14} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move step ${index + 1} down`}
                      disabled={index === form.steps.length - 1}
                      onClick={() =>
                        setForm((current) => ({
                          ...current,
                          steps: moveWorkflowStep(
                            { id: 'preview', ...current, createdAt: '', updatedAt: '' },
                            index,
                            1,
                          ).steps,
                        }))
                      }
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-ink-2 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                    >
                      <ArrowDown size={14} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove step ${index + 1}`}
                      onClick={() =>
                        setForm((current) => ({
                          ...current,
                          steps: current.steps.filter((_, position) => position !== index),
                        }))
                      }
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-ink-2 hover:text-warn focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                  <input
                    value={step.title}
                    onChange={(event) => updateStep(index, { title: event.target.value })}
                    aria-label={`Step ${index + 1} title`}
                    className={inputClass}
                  />
                  <textarea
                    value={step.command}
                    onChange={(event) => updateStep(index, { command: event.target.value })}
                    aria-label={`Step ${index + 1} command`}
                    rows={2}
                    className={textareaClass}
                  />
                  <input
                    value={step.description ?? ''}
                    onChange={(event) => updateStep(index, { description: event.target.value })}
                    aria-label={`Step ${index + 1} description`}
                    placeholder="Description"
                    className={inputClass}
                  />
                  <input
                    value={step.warning ?? ''}
                    onChange={(event) => updateStep(index, { warning: event.target.value })}
                    aria-label={`Step ${index + 1} warning`}
                    placeholder="Warning (optional)"
                    className={inputClass}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 border-t border-line pt-4">
            <h3 className="text-section-label font-semibold text-ink-2">Preview</h3>
            <div className="mt-3 grid min-w-0 gap-3 md:grid-cols-2">
              {form.variables.map((variable) => (
                <Field key={variable.name} label={variable.label}>
                  <input
                    value={String(effectiveValues[variable.name] ?? '')}
                    onChange={(event) =>
                      setValues((current) => ({ ...current, [variable.name]: event.target.value }))
                    }
                    aria-label={`Value for ${variable.label}`}
                    className={inputClass}
                  />
                </Field>
              ))}
              <Field label="Shell">
                <select
                  value={shell}
                  onChange={(event) => onShellChange(event.target.value as Shell)}
                  aria-label="Workflow preview shell"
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
            <ol className="mt-3 flex min-w-0 flex-col gap-2">
              {preview.map((entry, index) => (
                <li key={entry.step.id} className="min-w-0 rounded-row border border-line bg-bg p-3">
                  <p className="text-body font-semibold text-ink">
                    {index + 1}. {entry.step.title}
                  </p>
                  {entry.command ? (
                    <div className="mt-2">
                      <CodeBlock
                        command={entry.command}
                        label="workflow step"
                        copyTestId={`workflow-preview-copy-${index}`}
                      />
                    </div>
                  ) : (
                    <p className="mt-1 text-body text-warn">{entry.issues.join(' ')}</p>
                  )}
                </li>
              ))}
            </ol>
          </div>

          {error && (
            <p role="alert" className="mt-3 text-body font-medium text-warn">
              {error}
            </p>
          )}

          <div className="mt-4 flex gap-2">
            <button
              type="button"
              data-testid="workflow-save"
              onClick={save}
              className="inline-flex h-10 items-center rounded-full bg-ink px-5 text-chip font-semibold text-on-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              Save workflow
            </button>
            <button
              type="button"
              onClick={closeEditor}
              className="h-10 rounded-full border border-line px-4 text-chip font-medium text-ink-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              Cancel
            </button>
          </div>
        </SectionCard>
      )}
    </div>
  );
}
