import { z } from 'zod';
import type { Category, Manager, Task, Variant } from './types';

const kebabId = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be a kebab-case id');

export const managerSchema = z
  .object({
    id: kebabId,
    name: z.string().min(1),
    kind: z.enum(['package-manager', 'runtime', 'version-manager']),
    runner: z.string().min(1).nullable(),
    speedRank: z.number(),
    website: z.url(),
  })
  .strict() satisfies z.ZodType<Manager>;

export const categorySchema = z
  .object({
    id: kebabId,
    name: z.string().min(1),
    description: z.string().min(1),
    icon: z.string().min(1),
    order: z.number(),
  })
  .strict() satisfies z.ZodType<Category>;

export const variantSchema = z
  .object({
    manager: kebabId,
    command: z.string().min(1),
    note: z.string().optional(),
    minVersion: z.string().optional(),
    caveat: z.string().optional(),
    speedRank: z.number().optional(),
  })
  .strict() satisfies z.ZodType<Variant>;

export const taskSchema = z
  .object({
    id: kebabId,
    category: kebabId,
    title: z.string().min(3),
    description: z.string().min(3),
    tags: z.array(z.string()),
    aliases: z.array(z.string()),
    verified: z.boolean(),
    variants: z.array(variantSchema).min(1),
  })
  .strict() satisfies z.ZodType<Task>;

export const managersSchema = z.array(managerSchema);
export const categoriesSchema = z.array(categorySchema);
export const tasksSchema = z.array(taskSchema);

/** Parse unknown JSON with a schema, throwing one readable error with the source label. */
export function parseData<T>(value: unknown, schema: z.ZodType<T>, label: string): T {
  const result = schema.safeParse(value);

  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join('.') || '<root>'}: ${issue.message}`)
      .join('; ');
    throw new Error(`${label}: invalid data (${issues})`);
  }

  return result.data;
}
