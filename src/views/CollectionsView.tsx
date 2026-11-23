import { ArrowDown, ArrowUp, FolderPlus, Plus, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '../components/Badge';
import {
  CodeBlock,
  EmptyPanel,
  Field,
  inputClass,
  SectionCard,
} from '../components/DetailPrimitives';
import type { Manager, Task } from '../data/types';
import {
  addToCollection,
  createCollection,
  moveCollectionItem,
  removeFromCollection,
  renameCollection,
  type Collection,
} from '../lib/collections';
import { resolveFavorites } from '../lib/favorites';
import type { Snippet } from '../lib/snippets';
import { searchNamed } from '../search';

export interface CollectionRequest {
  ref: string;
  title: string;
  nonce: number;
}

interface CollectionsViewProps {
  collections: Collection[];
  onCollectionsChange: (
    next: Collection[] | ((current: Collection[]) => Collection[]),
  ) => void;
  tasks: Task[];
  managers: Manager[];
  snippets: Snippet[];
  query: string;
  request: CollectionRequest | null;
  onNotice: (message: string) => void;
}

interface ResolvedItem {
  title: string;
  command: string | null;
  meta: string;
}

function resolveItem(
  ref: string,
  fallbackTitle: string,
  tasks: Task[],
  managers: Manager[],
  snippets: Snippet[],
): ResolvedItem {
  if (ref.startsWith('snippet:')) {
    const snippet = snippets.find((candidate) => candidate.id === ref.slice('snippet:'.length));
    return {
      title: snippet?.title ?? fallbackTitle,
      command: snippet?.command ?? null,
      meta: snippet ? 'Your command' : 'Missing from this device',
    };
  }

  const entry = resolveFavorites([ref], tasks, managers)[0];
  if (!entry) {
    return { title: fallbackTitle, command: null, meta: 'Missing from bundled data' };
  }
  if (entry.kind === 'task') {
    return {
      title: entry.task.title,
      command: entry.task.variants[0]?.command ?? null,
      meta: 'Task · all variants',
    };
  }
  return {
    title: `${entry.task.title} · ${entry.manager?.name ?? entry.variant.manager}`,
    command: entry.variant.command,
    meta: 'Saved variant',
  };
}

/** Local named lists that mix built-in tasks, specific variants and user commands. */
export function CollectionsView({
  collections,
  onCollectionsChange,
  tasks,
  managers,
  snippets,
  query,
  request,
  onNotice,
}: CollectionsViewProps) {
  const [newName, setNewName] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [pending, setPending] = useState<CollectionRequest | null>(() => request);
  const [targetId, setTargetId] = useState(() => collections[0]?.id ?? '');
  const [targetName, setTargetName] = useState('');

  const visible = useMemo(
    () =>
      searchNamed(
        collections.map((collection) => ({
          id: collection.id,
          title: collection.name,
          description: collection.description ?? '',
          tags: [],
        })),
        query,
      ).flatMap((item) => collections.filter((collection) => collection.id === item.id)),
    [collections, query],
  );

  function create(): void {
    const name = newName.trim();
    if (!name) return;
    const collection = createCollection({ name });
    onCollectionsChange((current) => [collection, ...current]);
    setNewName('');
    setTargetId(collection.id);
    onNotice('Collection created');
  }

  function confirmAdd(): void {
    if (!pending) return;
    let destination = collections.find((collection) => collection.id === targetId);
    if (!destination && targetName.trim()) {
      destination = createCollection({ name: targetName.trim() });
      onCollectionsChange((current) => [destination as Collection, ...current]);
    }
    if (!destination) return;

    onCollectionsChange((current) =>
      current.map((collection) =>
        collection.id === destination?.id
          ? addToCollection(collection, { ref: pending.ref, title: pending.title })
          : collection,
      ),
    );
    setPending(null);
    onNotice('Added to collection');
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-4">
      <section className="flex min-w-0 flex-wrap items-end gap-3 rounded-card border border-line bg-card p-4 shadow-card">
        <div className="min-w-0 flex-1">
          <h2 className="text-card-title font-semibold text-ink">Collections</h2>
          <p className="mt-1 text-body text-ink-2">
            Group commands by project, task or environment. Stored on this device only.
          </p>
        </div>
        <div className="flex min-w-0 flex-wrap items-end gap-2">
          <div className="w-56 min-w-0">
            <Field label="New collection">
              <input
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                aria-label="New collection name"
                placeholder="e.g. Release day"
                className={inputClass}
              />
            </Field>
          </div>
          <button
            type="button"
            data-testid="collection-create"
            onClick={create}
            className="inline-flex h-11 items-center gap-1.5 rounded-full bg-ink px-4 text-chip font-semibold text-on-solid transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            <FolderPlus size={16} strokeWidth={1.75} aria-hidden="true" />
            Create
          </button>
        </div>
      </section>

      {visible.length === 0 ? (
        <EmptyPanel title="No collections yet">
          Create one here, then use “Add to collection” from a command or the builder.
        </EmptyPanel>
      ) : (
        <div className="grid min-w-0 gap-4 lg:grid-cols-2">
          {visible.map((collection) => (
            <section
              key={collection.id}
              data-testid={`collection-${collection.id}`}
              className="min-w-0 rounded-card border border-line bg-card p-4 shadow-card"
            >
              <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
                {renamingId === collection.id ? (
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <input
                      value={renameValue}
                      onChange={(event) => setRenameValue(event.target.value)}
                      aria-label="Collection name"
                      className={inputClass}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const name = renameValue.trim();
                        if (name) {
                          onCollectionsChange((current) =>
                            current.map((item) =>
                              item.id === collection.id
                                ? renameCollection(item, { name, description: item.description })
                                : item,
                            ),
                          );
                        }
                        setRenamingId(null);
                      }}
                      className="h-10 rounded-full bg-ink px-3 text-chip font-semibold text-on-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <div className="min-w-0">
                    <h3 className="break-words text-card-title font-semibold text-ink">
                      {collection.name}
                    </h3>
                    {collection.description && (
                      <p className="mt-1 text-body text-ink-2">{collection.description}</p>
                    )}
                  </div>
                )}
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`Rename ${collection.name}`}
                    onClick={() => {
                      setRenamingId(collection.id);
                      setRenameValue(collection.name);
                    }}
                    className="h-9 rounded-full border border-line px-3 text-count text-ink-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                  >
                    Rename
                  </button>
                  <button
                    type="button"
                    data-testid={`collection-delete-${collection.id}`}
                    aria-label={`Delete ${collection.name}`}
                    onClick={() => {
                      onCollectionsChange((current) =>
                        current.filter((item) => item.id !== collection.id),
                      );
                      onNotice('Collection deleted');
                    }}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink-2 hover:text-warn focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                  >
                    <Trash2 size={15} strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <p className="mt-3 text-count tabular-nums text-ink-3">
                {collection.items.length} saved commands
              </p>

              {collection.items.length === 0 ? (
                <p className="mt-3 rounded-row border border-dashed border-line bg-bg p-3 text-body text-ink-2">
                  Use “Add to collection” from any command detail or the builder.
                </p>
              ) : (
                <ol className="mt-3 flex min-w-0 flex-col gap-2">
                  {collection.items.map((item, index) => {
                    const resolved = resolveItem(item.ref, item.title, tasks, managers, snippets);
                    return (
                      <li
                        key={item.ref}
                        data-testid={`collection-item-${collection.id}-${index}`}
                        className="min-w-0 rounded-row border border-line bg-bg p-3"
                      >
                        <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="break-words text-body font-semibold text-ink">
                              {resolved.title}
                            </p>
                            <p className="mt-0.5 text-count text-ink-3">{resolved.meta}</p>
                            {item.note && (
                              <p className="mt-1 text-body text-ink-2">{item.note}</p>
                            )}
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              aria-label={`Move ${resolved.title} up`}
                              disabled={index === 0}
                              onClick={() =>
                                onCollectionsChange((current) =>
                                  current.map((entry) =>
                                    entry.id === collection.id
                                      ? moveCollectionItem(entry, index, -1)
                                      : entry,
                                  ),
                                )
                              }
                              className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-ink-2 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                            >
                              <ArrowUp size={14} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Move ${resolved.title} down`}
                              disabled={index === collection.items.length - 1}
                              onClick={() =>
                                onCollectionsChange((current) =>
                                  current.map((entry) =>
                                    entry.id === collection.id
                                      ? moveCollectionItem(entry, index, 1)
                                      : entry,
                                  ),
                                )
                              }
                              className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-ink-2 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                            >
                              <ArrowDown size={14} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Remove ${resolved.title}`}
                              onClick={() =>
                                onCollectionsChange((current) =>
                                  current.map((entry) =>
                                    entry.id === collection.id
                                      ? removeFromCollection(entry, item.ref)
                                      : entry,
                                  ),
                                )
                              }
                              className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-ink-2 hover:text-warn focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                            >
                              <X size={14} aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                        {resolved.command && (
                          <div className="mt-2">
                            <CodeBlock
                              command={resolved.command}
                              label="saved command"
                              copyTestId={`collection-copy-${collection.id}-${index}`}
                            />
                          </div>
                        )}
                        {!resolved.command && (
                          <Badge tone="warn">Unavailable on this device</Badge>
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          ))}
        </div>
      )}

      {pending && (
        <SectionCard title="Add to a collection" description={pending.title}>
          <div className="grid min-w-0 gap-3 sm:grid-cols-2">
            <Field label="Existing collection">
              <select
                value={targetId}
                onChange={(event) => setTargetId(event.target.value)}
                aria-label="Target collection"
                className={inputClass}
              >
                <option value="">Create a new one</option>
                {collections.map((collection) => (
                  <option key={collection.id} value={collection.id}>
                    {collection.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="New collection name" hint="Used when “Create a new one” is selected.">
              <input
                value={targetName}
                onChange={(event) => setTargetName(event.target.value)}
                aria-label="New collection name for item"
                className={inputClass}
              />
            </Field>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              data-testid="collection-add-confirm"
              onClick={confirmAdd}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-chip font-semibold text-on-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              <Plus size={15} strokeWidth={1.75} aria-hidden="true" />
              Add
            </button>
            <button
              type="button"
              onClick={() => setPending(null)}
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
