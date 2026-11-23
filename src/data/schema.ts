import { z } from 'zod';
import type { Category, Flag, Manager, Pack, Task, Variant } from './types';

const kebabId = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be a kebab-case id');
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'must be YYYY-MM-DD');
const platform = z.enum(['linux', 'macos', 'windows', 'bsd', 'any']);
const safety = z.enum(['read-only', 'modifying', 'destructive']);

const verificationSchema = z
  .object({
    status: z.enum([
      'verified-execution',
      'verified-docs',
      'community',
      'unverified',
      'deprecated',
      'unsupported',
    ]),
    method: z.enum(['execution', 'documentation', 'community', 'none']).optional(),
    testedVersion: z.string().optional(),
    os: z.string().optional(),
    source: z.url().optional(),
    verifiedOn: isoDate.optional(),
    notes: z.string().optional(),
    environment: z.string().optional(),
  })
  .strict();

const versionSchema = z
  .object({
    introduced: z.string().optional(),
    deprecated: z.string().optional(),
    removed: z.string().optional(),
    lastVerified: z.string().optional(),
    behavior: z.string().optional(),
  })
  .strict();

const argumentSchema = z
  .object({
    id: kebabId,
    label: z.string().min(1),
    kind: z.enum(['positional', 'flag']),
    token: z.string().optional(),
    placeholder: z.string().optional(),
    valueType: z.enum(['boolean', 'string', 'number', 'enum', 'list']),
    required: z.boolean().optional(),
    repeatable: z.boolean().optional(),
    defaultValue: z.union([z.string(), z.number(), z.boolean()]).optional(),
    acceptedValues: z.array(z.string()).optional(),
    description: z.string().optional(),
    conflicts: z.array(z.string()).optional(),
    requires: z.array(z.string()).optional(),
  })
  .strict();

const exampleSchema = z
  .object({
    command: z.string().min(1),
    description: z.string().optional(),
  })
  .strict();

export const packSchema = z
  .object({
    id: kebabId,
    name: z.string().min(1),
    description: z.string().min(1),
    ordering: z.enum(['speed', 'listed']),
    default: z.boolean().optional(),
    version: z.string().optional(),
    schemaVersion: z.string().optional(),
    appVersion: z.string().optional(),
    updatedAt: isoDate.optional(),
    source: z.url().optional(),
    commandCount: z.number().int().nonnegative().optional(),
    changelog: z.array(z.string()).optional(),
    destructiveNote: z.string().optional(),
  })
  .strict() satisfies z.ZodType<Pack>;

export const managerSchema = z
  .object({
    id: kebabId,
    name: z.string().min(1),
    kind: z.string().min(1),
    runner: z.string().min(1).nullable(),
    speedRank: z.number(),
    website: z.url(),
    packs: z.array(kebabId),
  })
  .strict() satisfies z.ZodType<Manager>;

export const categorySchema = z
  .object({
    id: kebabId,
    name: z.string().min(1),
    description: z.string().min(1),
    icon: z.string().min(1),
    order: z.number(),
    pack: kebabId,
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
    id: kebabId.optional(),
    title: z.string().optional(),
    explanation: z.string().optional(),
    syntax: z.string().optional(),
    positionals: z.array(argumentSchema).optional(),
    options: z.array(argumentSchema).optional(),
    examples: z.array(exampleSchema).optional(),
    exampleOutput: z.string().optional(),
    related: z.array(kebabId).optional(),
    aliases: z.array(z.string()).optional(),
    tags: z.array(z.string()).optional(),
    platforms: z.array(platform).optional(),
    safety: safety.optional(),
    maxVerifiedVersion: z.string().optional(),
    verification: verificationSchema.optional(),
    version: versionSchema.optional(),
    docs: z.array(z.url()).optional(),
    notes: z.string().optional(),
    warnings: z.array(z.string()).optional(),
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
    verifiedOn: isoDate.optional(),
    variants: z.array(variantSchema).min(1),
    name: z.string().optional(),
    subcategory: z.string().optional(),
    explanation: z.string().optional(),
    syntax: z.string().optional(),
    examples: z.array(exampleSchema).optional(),
    related: z.array(kebabId).optional(),
    platforms: z.array(platform).optional(),
    safety: safety.optional(),
    verification: verificationSchema.optional(),
    version: versionSchema.optional(),
    docs: z.array(z.url()).optional(),
    notes: z.string().optional(),
    warnings: z.array(z.string()).optional(),
  })
  .strict() satisfies z.ZodType<Task>;

export const flagSchema = z
  .object({
    id: kebabId,
    pack: kebabId,
    commands: z.array(kebabId).min(1),
    short: z.string().optional(),
    long: z.string().optional(),
    aliases: z.array(z.string()).optional(),
    description: z.string().min(3),
    explanation: z.string().optional(),
    argumentType: z.enum(['none', 'string', 'number', 'enum', 'list']),
    takesValue: z.boolean(),
    optional: z.boolean(),
    repeatable: z.boolean().optional(),
    defaultValue: z.string().optional(),
    acceptedValues: z.array(z.string()).optional(),
    example: z.string().optional(),
    version: versionSchema.optional(),
    platforms: z.array(platform).optional(),
    conflicts: z.array(kebabId).optional(),
    requires: z.array(kebabId).optional(),
    related: z.array(kebabId).optional(),
    verification: verificationSchema.optional(),
    source: z.url().optional(),
  })
  .strict() satisfies z.ZodType<Flag>;

export const packsSchema = z.array(packSchema);
export const managersSchema = z.array(managerSchema);
export const categoriesSchema = z.array(categorySchema);
export const tasksSchema = z.array(taskSchema);
export const flagsSchema = z.array(flagSchema);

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
