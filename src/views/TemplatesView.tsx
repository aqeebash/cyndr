import { CopyPlus, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '../components/Badge';
import {
  CodeBlock,
  EmptyPanel,
  Field,
  inputClass,
  SectionCard,
  textareaClass,
} from '../components/DetailPrimitives';
import { SHELLS, type Shell } from '../lib/shell';
import {
  createTemplate,
  duplicateTemplate,
  isTemplateList,
  renderTemplate,
  templateSchema,
  templateVariables,
  updateTemplate,
  type Template,
  type TemplateInput,
  type TemplateValues,
  type TemplateVariable,
} from '../lib/templates';
import { searchNamed } from '../search';

export interface TemplateDraft {
  command: string;
  title: string;
  nonce: number;
}

interface TemplatesViewProps {
  templates: Template[];
  onTemplatesChange: (next: Template[] | ((current: Template[]) => Template[])) => void;
  query: string;
  shell: Shell;
  draft: TemplateDraft | null;
  onShellChange: (shell: Shell) => void;
  onNotice: (message: string) => void;
}

const EMPTY_FORM: TemplateInput = {
  title: '',
  description: '',
  command: '',
  variables: [],
  tags: [],
};

function toForm(template?: Template): TemplateInput {
  if (!template) return { ...EMPTY_FORM, variables: [], tags: [] };
  return {
    title: template.title,
    description: template.description ?? '',
    command: template.command,
    variables: template.variables.map((variable) => ({ ...variable })),
    tags: [...template.tags],
  };
}

function parseTags(value: string): string[] {
  return value
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean);
}

/** Create, edit and locally render reusable commands with validated variables. */
export function TemplatesView({
  templates,
  onTemplatesChange,
  query,
  shell,
  draft,
  onShellChange,
  onNotice,
}: TemplatesViewProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<TemplateInput>(() =>
    draft
      ? { ...EMPTY_FORM, title: draft.title, command: draft.command, variables: [], tags: [] }
      : toForm(),
  );
  const [variableValues, setVariableValues] = useState<TemplateValues>({});
  const [error, setError] = useState<string | null>(null);

  const visible = useMemo(() => searchNamed(templates, query), [templates, query]);
  const previewTemplate = useMemo<Template>(
    () => ({
      id: 'preview',
      ...form,
      createdAt: '',
      updatedAt: '',
    }),
    [form],
  );
  const effectiveValues = useMemo<TemplateValues>(
    () =>
      Object.fromEntries(
        form.variables.map((variable) => [
          variable.name,
          variableValues[variable.name] ?? variable.defaultValue ?? '',
        ]),
      ),
    [form.variables, variableValues],
  );
  const preview = useMemo(
    () => renderTemplate(previewTemplate, effectiveValues, shell),
    [previewTemplate, effectiveValues, shell],
  );
  const detected = useMemo(() => templateVariables(form.command), [form.command]);

  function openEditor(template?: Template): void {
    setEditingId(template?.id ?? null);
    setForm(toForm(template));
    setVariableValues({});
    setError(null);
  }

  function closeEditor(): void {
    setEditingId(null);
    setForm(toForm());
    setVariableValues({});
    setError(null);
  }

  function updateVariable(index: number, patch: Partial<TemplateVariable>): void {
    setForm((current) => ({
      ...current,
      variables: current.variables.map((variable, position) =>
        position === index ? { ...variable, ...patch } : variable,
      ),
    }));
  }

  function addVariable(): void {
    const used = new Set(form.variables.map((variable) => variable.name));
    const suggested = detected.find((name) => !used.has(name)) ?? `VAR${form.variables.length + 1}`;
    setForm((current) => ({
      ...current,
      variables: [
        ...current.variables,
        {
          name: suggested,
          label: suggested.replaceAll('_', ' ').toLowerCase(),
          type: 'text',
          required: true,
        },
      ],
    }));
  }

  function save(): void {
    const result = templateSchema.safeParse(previewTemplate);
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? 'Check the template fields.');
      return;
    }

    const clean: TemplateInput = {
      ...form,
      title: form.title.trim(),
      command: form.command.trim(),
      description: form.description?.trim() || undefined,
      tags: form.tags.map((tag) => tag.trim()).filter(Boolean),
    };

    if (editingId) {
      const existing = templates.find((template) => template.id === editingId);
      if (!existing) return;
      onTemplatesChange((current) =>
        current.map((template) =>
          template.id === editingId ? updateTemplate(template, clean) : template,
        ),
      );
      onNotice('Template updated');
    } else {
      const created = createTemplate(clean);
      if (!isTemplateList([created])) return;
      onTemplatesChange((current) => [created, ...current]);
      setEditingId(created.id);
      onNotice('Template created');
    }
    setError(null);
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-4">
      <section className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-card p-4 shadow-card">
        <div className="min-w-0">
          <h2 className="text-card-title font-semibold text-ink">Templates</h2>
          <p className="mt-1 text-body text-ink-2">
            Store parameterized commands locally. Values are quoted before substitution.
          </p>
        </div>
        <button
          type="button"
          data-testid="template-add"
          onClick={() => openEditor()}
          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-chip font-semibold text-on-solid transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
          New template
        </button>
      </section>

      {visible.length === 0 && !editingId && (
        <EmptyPanel title="No templates yet">
          Save a command from the builder, or create one here with {`{{VARIABLE}}`} placeholders.
        </EmptyPanel>
      )}

      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        {visible.map((template) => (
          <article
            key={template.id}
            data-testid={`template-${template.id}`}
            className="flex min-w-0 flex-col gap-3 rounded-card border border-line bg-card p-4 shadow-card"
          >
            <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="break-words text-card-title font-semibold text-ink">
                  {template.title}
                </h3>
                {template.description && (
                  <p className="mt-1 text-body text-ink-2">{template.description}</p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  data-testid={`template-edit-${template.id}`}
                  aria-label={`Edit ${template.title}`}
                  onClick={() => openEditor(template)}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-bg text-ink-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  <Pencil size={15} strokeWidth={1.75} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  data-testid={`template-duplicate-${template.id}`}
                  aria-label={`Duplicate ${template.title}`}
                  onClick={() => {
                    const copy = duplicateTemplate(template);
                    onTemplatesChange((current) => [copy, ...current]);
                    onNotice('Template duplicated');
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-bg text-ink-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  <CopyPlus size={15} strokeWidth={1.75} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  data-testid={`template-delete-${template.id}`}
                  aria-label={`Delete ${template.title}`}
                  onClick={() => {
                    onTemplatesChange((current) =>
                      current.filter((candidate) => candidate.id !== template.id),
                    );
                    if (editingId === template.id) closeEditor();
                    onNotice('Template deleted');
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-bg text-ink-2 hover:text-warn focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  <Trash2 size={15} strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>
            </div>

            <CodeBlock
              command={template.command}
              label="template command"
              copyTestId={`template-copy-${template.id}`}
            />

            <div className="flex min-w-0 flex-wrap gap-1.5">
              {template.variables.map((variable) => (
                <Badge key={variable.name} tone="neutral">
                  {`{{${variable.name}}}`}
                </Badge>
              ))}
              {template.tags.map((tag) => (
                <Badge key={tag} tone="accent">
                  {tag}
                </Badge>
              ))}
            </div>
          </article>
        ))}
      </div>

      {editingId || form.title || form.command ? (
        <SectionCard
          title={editingId ? 'Edit template' : 'New template'}
          description="Use UPPER_SNAKE_CASE for variable names."
          actions={
            <button
              type="button"
              data-testid="template-editor-close"
              aria-label="Close template editor"
              onClick={closeEditor}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-bg text-ink-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              <X size={16} strokeWidth={1.75} aria-hidden="true" />
            </button>
          }
        >
          <div className="grid min-w-0 gap-3 md:grid-cols-2">
            <Field label="Title">
              <input
                data-testid="template-title"
                value={form.title}
                onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                aria-label="Template title"
                className={inputClass}
              />
            </Field>
            <Field label="Tags" hint="Separate tags with commas.">
              <input
                value={form.tags.join(', ')}
                onChange={(event) =>
                  setForm((current) => ({ ...current, tags: parseTags(event.target.value) }))
                }
                aria-label="Template tags"
                className={inputClass}
              />
            </Field>
          </div>
          <div className="mt-3">
            <Field label="Description">
              <input
                value={form.description ?? ''}
                onChange={(event) =>
                  setForm((current) => ({ ...current, description: event.target.value }))
                }
                aria-label="Template description"
                className={inputClass}
              />
            </Field>
          </div>
          <div className="mt-3">
            <Field label="Command">
              <textarea
                data-testid="template-command"
                value={form.command}
                onChange={(event) =>
                  setForm((current) => ({ ...current, command: event.target.value }))
                }
                aria-label="Template command"
                rows={3}
                className={textareaClass}
              />
            </Field>
          </div>

          <div className="mt-4 border-t border-line pt-4">
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
              <h3 className="text-section-label font-semibold text-ink-2">Variables</h3>
              <button
                type="button"
                data-testid="template-add-variable"
                onClick={addVariable}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-bg px-3 text-count font-medium text-ink-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
                Add variable
              </button>
            </div>
            {detected.length > 0 && (
              <p className="mt-2 text-count text-ink-3">Detected: {detected.join(', ')}</p>
            )}

            <div className="mt-3 grid min-w-0 gap-3">
              {form.variables.map((variable, index) => (
                <div
                  key={`${index}-${variable.name}`}
                  className="grid min-w-0 gap-2 rounded-row border border-line bg-bg p-3 sm:grid-cols-2"
                >
                  <Field label="Name">
                    <input
                      value={variable.name}
                      onChange={(event) => updateVariable(index, { name: event.target.value })}
                      aria-label={`Variable ${index + 1} name`}
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Label">
                    <input
                      value={variable.label}
                      onChange={(event) => updateVariable(index, { label: event.target.value })}
                      aria-label={`Variable ${index + 1} label`}
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Type">
                    <select
                      value={variable.type}
                      onChange={(event) =>
                        updateVariable(index, {
                          type: event.target.value as TemplateVariable['type'],
                        })
                      }
                      aria-label={`Variable ${index + 1} type`}
                      className={inputClass}
                    >
                      {['text', 'number', 'boolean', 'select'].map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Default value">
                    <input
                      value={variable.defaultValue ?? ''}
                      onChange={(event) =>
                        updateVariable(index, { defaultValue: event.target.value })
                      }
                      aria-label={`Variable ${index + 1} default value`}
                      className={inputClass}
                    />
                  </Field>
                  {variable.type === 'select' && (
                    <Field label="Allowed values" hint="Separate values with commas.">
                      <input
                        value={(variable.allowedValues ?? []).join(', ')}
                        onChange={(event) =>
                          updateVariable(index, { allowedValues: parseTags(event.target.value) })
                        }
                        aria-label={`Variable ${index + 1} allowed values`}
                        className={inputClass}
                      />
                    </Field>
                  )}
                  <Field label="Validation pattern" hint="Optional regular expression.">
                    <input
                      value={variable.pattern ?? ''}
                      onChange={(event) => updateVariable(index, { pattern: event.target.value })}
                      aria-label={`Variable ${index + 1} validation pattern`}
                      className={inputClass}
                    />
                  </Field>
                  <label className="flex items-center gap-2 text-body text-ink">
                    <input
                      type="checkbox"
                      checked={variable.required ?? false}
                      onChange={(event) =>
                        updateVariable(index, { required: event.target.checked })
                      }
                      aria-label={`Variable ${index + 1} required`}
                      className="h-5 w-5 accent-accent"
                    />
                    Required
                  </label>
                  <button
                    type="button"
                    aria-label={`Remove variable ${index + 1}`}
                    onClick={() =>
                      setForm((current) => ({
                        ...current,
                        variables: current.variables.filter((_, position) => position !== index),
                      }))
                    }
                    className="h-10 justify-self-start rounded-full border border-line px-3 text-chip text-ink-2 hover:text-warn focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 border-t border-line pt-4">
            <h3 className="text-section-label font-semibold text-ink-2">Live preview</h3>
            <div className="mt-3 grid min-w-0 gap-3 md:grid-cols-2">
              {form.variables.map((variable) => (
                <Field key={variable.name} label={variable.label}>
                  <input
                    value={String(effectiveValues[variable.name] ?? '')}
                    onChange={(event) =>
                      setVariableValues((current) => ({
                        ...current,
                        [variable.name]: event.target.value,
                      }))
                    }
                    aria-label={`Value for ${variable.label}`}
                    className={inputClass}
                  />
                </Field>
              ))}
              <Field label="Preview shell">
                <select
                  value={shell}
                  onChange={(event) => onShellChange(event.target.value as Shell)}
                  aria-label="Template preview shell"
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
            <div className="mt-3">
              {preview.command ? (
                <CodeBlock
                  command={preview.command}
                  label="rendered template"
                  copyTestId="template-preview-copy"
                />
              ) : (
                <p className="text-body text-warn">{preview.issues.join(' ')}</p>
              )}
            </div>
          </div>

          {error && (
            <p role="alert" className="mt-3 text-body font-medium text-warn">
              {error}
            </p>
          )}

          <div className="mt-4 flex gap-2">
            <button
              type="button"
              data-testid="template-save"
              onClick={save}
              className="inline-flex h-10 items-center rounded-full bg-ink px-5 text-chip font-semibold text-on-solid transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              {editingId ? 'Save changes' : 'Create template'}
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
      ) : null}
    </div>
  );
}
