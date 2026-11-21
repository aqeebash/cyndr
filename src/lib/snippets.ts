import { z } from 'zod';
import type { Category } from '../data/types';

export const SNIPPETS_STORAGE_KEY = 'cyndr:snippets:v1';
export const MY_COMMANDS_CATEGORY_ID = 'my-commands';

export const MY_COMMANDS_CATEGORY: Category = {
  id: MY_COMMANDS_CATEGORY_ID,
  name: 'My commands',
  description: 'Commands you added yourself.',
  icon: 'terminal',
  order: 1000,
  pack: 'js',
};

export const snippetSchema = z
  .object({
    id: z.string().min(1),
    title: z.string().min(1),
    command: z.string().min(1),
    note: z.string().optional(),
    tags: z.array(z.string()),
    createdAt: z.string().min(1),
    updatedAt: z.string().min(1),
  })
  .strict();
export type Snippet = z.infer<typeof snippetSchema>;

export const snippetsSchema = z.array(snippetSchema);

export interface SnippetInput {
  title: string;
  command: string;
  note?: string;
  tags: string[];
}

function createId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }

  return `snippet-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function parseTags(raw: string): string[] {
  const seen = new Set<string>();

  return raw
    .split(',')
    .map((tag) => tag.trim())
    .filter((tag) => {
      if (!tag || seen.has(tag)) return false;
      seen.add(tag);
      return true;
    });
}

export function createSnippet(input: SnippetInput): Snippet {
  const now = new Date().toISOString();

  return {
    id: createId(),
    title: input.title.trim(),
    command: input.command,
    note: input.note?.trim() || undefined,
    tags: parseTags(input.tags.join(', ')),
    createdAt: now,
    updatedAt: now,
  };
}

export function updateSnippet(snippet: Snippet, input: SnippetInput): Snippet {
  return {
    ...snippet,
    title: input.title.trim(),
    command: input.command,
    note: input.note?.trim() || undefined,
    tags: parseTags(input.tags.join(', ')),
    updatedAt: new Date().toISOString(),
  };
}

export function isSnippetList(value: unknown): value is Snippet[] {
  return snippetsSchema.safeParse(value).success;
}
