import type { CommandArgument } from '../data/types';
import { buildShellCommand, type CommandPart, type Shell } from './shell';

export type BuilderValue = boolean | string | number | string[];
export type BuilderValues = Record<string, BuilderValue>;

export interface BuildIssue {
  id: string;
  message: string;
}

export interface BuildResult {
  command: string | null;
  parts: CommandPart[];
  issues: BuildIssue[];
  warnings: string[];
}

export function defaultBuilderValues(args: CommandArgument[]): BuilderValues {
  const values: BuilderValues = {};
  for (const arg of args) {
    if (arg.defaultValue !== undefined) values[arg.id] = arg.defaultValue;
    else if (arg.valueType === 'boolean') values[arg.id] = false;
    else if (arg.repeatable) values[arg.id] = [];
    else values[arg.id] = '';
  }
  return values;
}

/**
 * Best-effort command prefix for structured builder data. Stops at the first flag,
 * placeholder or assignment token so arguments are not duplicated in the output.
 */
export function builderBase(command: string): string {
  const tokens = command.trim().split(/\s+/).filter(Boolean);
  const base: string[] = [];

  for (const token of tokens) {
    if (token.startsWith('-') || token.includes('=') || /[<[{]/.test(token)) break;
    base.push(token);
  }

  return base.join(' ') || tokens[0] || '';
}

function isActive(value: BuilderValue | undefined): boolean {
  if (value === undefined) return false;
  if (typeof value === 'boolean') return value;
  if (Array.isArray(value)) return value.length > 0;
  return value.toString().trim().length > 0;
}

function valuesForArg(value: BuilderValue | undefined): string[] {
  if (value === undefined || value === null || typeof value === 'boolean') return [];
  const raw = Array.isArray(value) ? value : [value];
  return raw
    .flatMap((item) => String(item).split(argSeparator))
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

// Repeated string arguments may be pasted as "a, b" in the builder form.
const argSeparator = /,(?!.*=)/;

/** Build a command from structured arguments. No string is ever executed. */
export function buildCommand(
  base: string,
  args: CommandArgument[],
  values: BuilderValues,
  shell: Shell = 'posix',
): BuildResult {
  const parts: CommandPart[] = base
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((text) => ({ text, quote: false }));
  const issues: BuildIssue[] = [];
  const warnings: string[] = [];
  const active = new Set(args.filter((arg) => isActive(values[arg.id])).map((arg) => arg.id));

  for (const arg of args) {
    const value = values[arg.id];

    if (arg.kind === 'positional') {
      const items = valuesForArg(value);
      if (items.length === 0 && arg.required) {
        issues.push({ id: arg.id, message: `${arg.label} is required.` });
      }
      if (arg.repeatable) {
        for (const item of items) parts.push({ text: item, quote: true });
      } else if (items.length > 1) {
        issues.push({ id: arg.id, message: `${arg.label} accepts a single value.` });
      } else if (items.length === 1) {
        parts.push({ text: items[0], quote: true });
      }
      continue;
    }

    if (!isActive(value)) {
      if (arg.required) issues.push({ id: arg.id, message: `${arg.label} is required.` });
      continue;
    }

    for (const conflict of arg.conflicts ?? []) {
      if (active.has(conflict)) {
        const other = args.find((candidate) => candidate.id === conflict);
        issues.push({
          id: arg.id,
          message: `${arg.label} conflicts with ${other?.label ?? conflict}.`,
        });
      }
    }
    for (const requirement of arg.requires ?? []) {
      if (!active.has(requirement)) {
        const other = args.find((candidate) => candidate.id === requirement);
        issues.push({
          id: arg.id,
          message: `${arg.label} requires ${other?.label ?? requirement}.`,
        });
      }
    }

    if (!arg.token) {
      issues.push({ id: arg.id, message: `${arg.label} has no flag token in the data.` });
      continue;
    }

    if (arg.valueType === 'boolean') {
      parts.push({ text: arg.token, quote: false });
      continue;
    }

    if (arg.valueType === 'number') {
      const items = valuesForArg(value);
      for (const item of items) {
        if (!/^-?\d+(?:\.\d+)?$/.test(item)) {
          issues.push({ id: arg.id, message: `${arg.label} must be a number.` });
          break;
        }
      }
    }

    if (arg.valueType === 'enum') {
      const allowed = arg.acceptedValues ?? [];
      for (const item of valuesForArg(value)) {
        if (allowed.length > 0 && !allowed.includes(item)) {
          issues.push({
            id: arg.id,
            message: `${arg.label} must be one of: ${allowed.join(', ')}.`,
          });
        }
      }
    }

    const items = valuesForArg(value);
    if (items.length > 1 && !arg.repeatable) {
      warnings.push(`${arg.label} was given ${items.length} values; only the first is used.`);
    }
    for (const item of arg.repeatable ? items : items.slice(0, 1)) {
      parts.push({ text: arg.token, quote: false });
      parts.push({ text: item, quote: true });
    }
  }

  const rendered = buildShellCommand(parts, shell);
  if (rendered === null) {
    issues.push({
      id: 'shell',
      message: 'A value cannot be represented safely in the selected shell. Try another shell.',
    });
  }
  if (issues.length > 0) {
    return { command: null, parts, issues, warnings };
  }

  return { command: rendered, parts, issues, warnings };
}
