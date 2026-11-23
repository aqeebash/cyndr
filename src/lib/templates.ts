import { z } from 'zod';
import { quoteShellToken, type Shell } from './shell';

export const TEMPLATES_STORAGE_KEY = 'cyndr:templates:v1';

export const templateVariableSchema = z
  .object({
    name: z.string().regex(/^[A-Z][A-Z0-9_]*$/, 'use UPPER_SNAKE_CASE'),
    label: z.string().min(1),
    description: z.string().optional(),
    type: z.enum(['text', 'number', 'boolean', 'select']),
    required: z.boolean().optional(),
    defaultValue: z.string().optional(),
    allowedValues: z.array(z.string()).optional(),
    pattern: z.string().max(200).optional(),
  })
  .strict();

export const templateSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    description: z.string().optional(),
    command: z.string().min(1),
    variables: z.array(templateVariableSchema),
    tags: z.array(z.string()),
    category: z.string().optional(),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .strict();

export type TemplateVariable = z.infer<typeof templateVariableSchema>;
export type Template = z.infer<typeof templateSchema>;
export type TemplateInput = Pick<
  Template,
  'title' | 'description' | 'command' | 'variables' | 'tags' | 'category'
>;

export type TemplateValues = Record<string, string | boolean>;

export function isTemplateList(value: unknown): value is Template[] {
  return z.array(templateSchema).safeParse(value).success;
}

function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `template-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createTemplate(input: TemplateInput): Template {
  const now = new Date().toISOString();
  return { id: newId(), ...input, createdAt: now, updatedAt: now };
}

export function updateTemplate(template: Template, input: TemplateInput): Template {
  return { ...template, ...input, updatedAt: new Date().toISOString() };
}

export function duplicateTemplate(template: Template): Template {
  return createTemplate({
    ...template,
    title: `${template.title} (copy)`,
    variables: template.variables.map((variable) => ({ ...variable })),
    tags: [...template.tags],
  });
}

/** Names referenced by {{NAME}} placeholders, in first-appearance order. */
export function templateVariables(command: string): string[] {
  return [...new Set([...command.matchAll(/\{\{([A-Z][A-Z0-9_]*)\}\}/g)].map((match) => match[1]))];
}

export interface TemplateRenderResult {
  command: string | null;
  issues: string[];
}

/** Substitute validated, shell-quoted values. Never executes the result. */
export function renderTemplate(
  template: Template,
  values: TemplateValues,
  shell: Shell = 'posix',
): TemplateRenderResult {
  const issues: string[] = [];
  const invalid = new Set<string>();
  let command = template.command;

  for (const variable of template.variables) {
    const raw = values[variable.name];
    const value = typeof raw === 'boolean' ? String(raw) : (raw ?? '').trim();

    if (!value) {
      if (variable.required) {
        issues.push(`${variable.label} is required.`);
        invalid.add(variable.name);
      }
      continue;
    }
    if (variable.type === 'number' && !/^-?\d+(?:\.\d+)?$/.test(value)) {
      issues.push(`${variable.label} must be a number.`);
      invalid.add(variable.name);
      continue;
    }
    if (
      variable.type === 'select' &&
      variable.allowedValues?.length &&
      !variable.allowedValues.includes(value)
    ) {
      issues.push(`${variable.label} must be one of: ${variable.allowedValues.join(', ')}.`);
      invalid.add(variable.name);
      continue;
    }
    if (variable.type === 'boolean' && value !== 'true' && value !== 'false') {
      issues.push(`${variable.label} must be true or false.`);
      invalid.add(variable.name);
      continue;
    }
    if (variable.pattern) {
      try {
        if (!new RegExp(`^(?:${variable.pattern})$`).test(value)) {
          issues.push(`${variable.label} does not match the expected format.`);
          invalid.add(variable.name);
          continue;
        }
      } catch {
        issues.push(`${variable.label} has an invalid validation rule in the template.`);
        invalid.add(variable.name);
        continue;
      }
    }

    // Boolean values are literal keywords; all other values are quoted for the shell.
    const token =
      variable.type === 'boolean' ? { text: value, safe: true } : quoteShellToken(value, shell);
    if (!token.safe) {
      issues.push(`${variable.label} cannot be represented safely in the selected shell.`);
      invalid.add(variable.name);
      continue;
    }
    command = command.replaceAll(`{{${variable.name}}}`, token.text);
  }

  const unresolved = templateVariables(command).filter((name) => !invalid.has(name));
  if (unresolved.length > 0) {
    issues.push(`No value supplied for: ${unresolved.join(', ')}.`);
  }
  if (/[\r\n]/.test(command)) {
    issues.push('Templates must produce a single command line.');
  }

  return { command: issues.length === 0 ? command : null, issues };
}
