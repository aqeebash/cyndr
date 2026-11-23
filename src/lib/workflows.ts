import { z } from 'zod';
import { quoteShellToken, type Shell } from './shell';
import { type TemplateValues, type TemplateVariable } from './templates';
import { templateVariableSchema } from './templates';

export const WORKFLOWS_STORAGE_KEY = 'cyndr:workflows:v1';

export const workflowStepSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    command: z.string().min(1),
    description: z.string().optional(),
    note: z.string().optional(),
    warning: z.string().optional(),
    dependsOn: z.array(z.string()).optional(),
  })
  .strict();

export const workflowSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    description: z.string().optional(),
    pack: z.string().optional(),
    steps: z.array(workflowStepSchema),
    variables: z.array(templateVariableSchema),
    tags: z.array(z.string()),
    notes: z.string().optional(),
    warnings: z.array(z.string()).optional(),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .strict();

export type WorkflowStep = z.infer<typeof workflowStepSchema>;
export type Workflow = z.infer<typeof workflowSchema>;
export type WorkflowInput = Pick<
  Workflow,
  'name' | 'description' | 'pack' | 'steps' | 'variables' | 'tags' | 'notes' | 'warnings'
>;

export function isWorkflowList(value: unknown): value is Workflow[] {
  return z.array(workflowSchema).safeParse(value).success;
}

function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `workflow-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createWorkflow(input: WorkflowInput): Workflow {
  const now = new Date().toISOString();
  return { id: newId(), ...input, createdAt: now, updatedAt: now };
}

export function updateWorkflow(workflow: Workflow, input: WorkflowInput): Workflow {
  return { ...workflow, ...input, updatedAt: new Date().toISOString() };
}

export function duplicateWorkflow(workflow: Workflow): Workflow {
  return createWorkflow({
    ...workflow,
    name: `${workflow.name} (copy)`,
    steps: workflow.steps.map((step) => ({ ...step, id: newId(), dependsOn: [] })),
    variables: workflow.variables.map((variable) => ({ ...variable })),
    tags: [...workflow.tags],
    warnings: workflow.warnings ? [...workflow.warnings] : undefined,
  });
}

export function moveWorkflowStep(workflow: Workflow, index: number, delta: number): Workflow {
  const target = index + delta;
  if (index < 0 || target < 0 || target >= workflow.steps.length) return workflow;
  const steps = [...workflow.steps];
  const [moved] = steps.splice(index, 1);
  if (!moved) return workflow;
  steps.splice(target, 0, moved);
  return { ...workflow, steps, updatedAt: new Date().toISOString() };
}

export interface WorkflowPreviewStep {
  step: WorkflowStep;
  command: string | null;
  issues: string[];
}

/** Render every step with validated, shell-quoted variable values. Never executes. */
export function previewWorkflow(
  workflow: Workflow,
  values: TemplateValues,
  shell: Shell = 'posix',
): WorkflowPreviewStep[] {
  return workflow.steps.map((step) => {
    const issues: string[] = [];
    let command = step.command;

    for (const variable of workflow.variables as TemplateVariable[]) {
      const raw = values[variable.name];
      const value = typeof raw === 'boolean' ? String(raw) : (raw ?? '').trim();
      if (!value) {
        if (variable.required) issues.push(`${variable.label} is required.`);
        continue;
      }
      if (variable.type === 'number' && !/^-?\d+(?:\.\d+)?$/.test(value)) {
        issues.push(`${variable.label} must be a number.`);
        continue;
      }
      if (variable.type === 'select' && variable.allowedValues?.length && !variable.allowedValues.includes(value)) {
        issues.push(`${variable.label} must be one of: ${variable.allowedValues.join(', ')}.`);
        continue;
      }
      const token = quoteShellToken(value, shell);
      if (!token.safe) {
        issues.push(`${variable.label} cannot be represented safely in the selected shell.`);
        continue;
      }
      command = command.replaceAll(`{{${variable.name}}}`, token.text);
    }

    if (/\{\{[A-Z][A-Z0-9_]*\}\}/.test(command)) issues.push('Some variables are unresolved.');
    return { step, command: issues.length === 0 ? command : null, issues };
  });
}
