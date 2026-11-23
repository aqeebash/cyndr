import { z } from 'zod';
import { commandFavoriteKey, taskFavoriteKey } from './favorites';

export const COLLECTIONS_STORAGE_KEY = 'cyndr:collections:v1';

export const collectionItemSchema = z
  .object({
    ref: z.string().min(1),
    title: z.string().min(1),
    note: z.string().optional(),
  })
  .strict();

export const collectionSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    description: z.string().optional(),
    items: z.array(collectionItemSchema),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .strict();

export type CollectionItem = z.infer<typeof collectionItemSchema>;
export type Collection = z.infer<typeof collectionSchema>;
export type CollectionInput = Pick<Collection, 'name' | 'description'>;

export function isCollectionList(value: unknown): value is Collection[] {
  return z.array(collectionSchema).safeParse(value).success;
}

/** Stable reference used by collections and favorites for built-in commands. */
export function commandCollectionRef(taskId: string, managerId?: string): string {
  return managerId ? commandFavoriteKey(taskId, managerId) : taskFavoriteKey(taskId);
}

function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `collection-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createCollection(input: CollectionInput): Collection {
  const now = new Date().toISOString();
  return { id: newId(), ...input, items: [], createdAt: now, updatedAt: now };
}

export function renameCollection(collection: Collection, input: CollectionInput): Collection {
  return { ...collection, ...input, updatedAt: new Date().toISOString() };
}

export function addToCollection(collection: Collection, item: CollectionItem): Collection {
  if (collection.items.some((existing) => existing.ref === item.ref)) return collection;
  return {
    ...collection,
    items: [...collection.items, item],
    updatedAt: new Date().toISOString(),
  };
}

export function removeFromCollection(collection: Collection, ref: string): Collection {
  return {
    ...collection,
    items: collection.items.filter((item) => item.ref !== ref),
    updatedAt: new Date().toISOString(),
  };
}

/** Move an item by one slot. Returns the original collection when the move is impossible. */
export function moveCollectionItem(collection: Collection, index: number, delta: number): Collection {
  const target = index + delta;
  if (index < 0 || target < 0 || target >= collection.items.length) return collection;
  const items = [...collection.items];
  const [moved] = items.splice(index, 1);
  if (!moved) return collection;
  items.splice(target, 0, moved);
  return { ...collection, items, updatedAt: new Date().toISOString() };
}
