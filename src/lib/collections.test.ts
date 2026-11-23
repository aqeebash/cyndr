// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  addToCollection,
  createCollection,
  moveCollectionItem,
  removeFromCollection,
  renameCollection,
} from './collections';

describe('collections', () => {
  it('adds, deduplicates and reorders items', () => {
    let collection = createCollection({ name: 'Daily Git', description: 'Everyday commands' });
    collection = addToCollection(collection, { ref: 'task:git-status', title: 'Status' });
    collection = addToCollection(collection, { ref: 'task:git-log', title: 'Log' });
    collection = addToCollection(collection, { ref: 'task:git-status', title: 'Duplicate' });

    expect(collection.items).toHaveLength(2);
    collection = moveCollectionItem(collection, 0, 1);
    expect(collection.items.map((item) => item.ref)).toEqual(['task:git-log', 'task:git-status']);

    collection = removeFromCollection(collection, 'task:git-log');
    collection = renameCollection(collection, { name: 'Git daily', description: undefined });
    expect(collection.name).toBe('Git daily');
    expect(collection.items).toHaveLength(1);
  });

  it('keeps the collection unchanged for impossible moves', () => {
    const collection = addToCollection(
      createCollection({ name: 'One' }),
      { ref: 'task:a', title: 'A' },
    );
    expect(moveCollectionItem(collection, 0, 1)).toBe(collection);
  });
});
