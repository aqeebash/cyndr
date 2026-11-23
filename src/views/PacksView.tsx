import { Check, ExternalLink, ShieldAlert } from 'lucide-react';
import { useMemo } from 'react';
import { Badge } from '../components/Badge';
import { EmptyPanel, MetaRows, SectionCard } from '../components/DetailPrimitives';
import type { Pack } from '../data/types';
import { ALL_PACKS_ID, type PackStats } from '../lib/packs';
import { searchNamed } from '../search';

interface PacksViewProps {
  packs: Pack[];
  stats: Record<string, PackStats>;
  activePackId: string;
  query: string;
  onSelect: (id: string) => void;
}

/** Catalogue of bundled, versioned offline packs. */
export function PacksView({
  packs,
  stats,
  activePackId,
  query,
  onSelect,
}: PacksViewProps) {
  const visible = useMemo(
    () =>
      searchNamed(
        packs.map((pack) => ({
          id: pack.id,
          title: `${pack.name} ${pack.id}`,
          description: pack.description,
          tags: [pack.version ?? '', pack.source ?? ''],
        })),
        query,
      ).flatMap((item) => packs.filter((pack) => pack.id === item.id)),
    [packs, query],
  );

  const totals = useMemo(
    () =>
      packs.reduce(
        (sum, pack) => {
          const entry = stats[pack.id];
          return {
            commandCount: sum.commandCount + (entry?.commandCount ?? 0),
            variantCount: sum.variantCount + (entry?.variantCount ?? 0),
            flagCount: sum.flagCount + (entry?.flagCount ?? 0),
          };
        },
        { commandCount: 0, variantCount: 0, flagCount: 0 },
      ),
    [packs, stats],
  );

  return (
    <div className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-4">
      <SectionCard
        title="Installed command packs"
        description="All content is bundled with the app. No pack is downloaded at runtime."
        actions={
          <button
            type="button"
            data-testid="pack-select-all"
            onClick={() => onSelect(ALL_PACKS_ID)}
            className={`inline-flex h-10 items-center gap-1.5 rounded-full border px-3 text-chip font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
              activePackId === ALL_PACKS_ID
                ? 'border-accent bg-accent-soft text-accent-ink'
                : 'border-line bg-bg text-ink-2 hover:text-ink'
            }`}
          >
            {activePackId === ALL_PACKS_ID && <Check size={15} aria-hidden="true" />}
            Browse all packs
          </button>
        }
      >
        <MetaRows
          rows={[
            { label: 'Packs', value: packs.length },
            { label: 'Commands', value: totals.commandCount },
            { label: 'Manager variants', value: totals.variantCount },
            { label: 'Recorded flags', value: totals.flagCount },
          ]}
        />
      </SectionCard>

      {visible.length === 0 ? (
        <EmptyPanel title="No packs match">Try a different search term.</EmptyPanel>
      ) : (
        <div className="grid min-w-0 gap-4 lg:grid-cols-2">
          {visible.map((pack) => {
            const entry = stats[pack.id];
            const isActive = activePackId === pack.id;
            return (
              <article
                key={pack.id}
                data-testid={`pack-${pack.id}`}
                className="flex min-w-0 flex-col gap-3 rounded-card border border-line bg-card p-4 shadow-card"
              >
                <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="break-words text-card-title font-semibold text-ink">
                      {pack.name}
                    </h2>
                    <p className="mt-1 text-body text-ink-2">{pack.description}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-1.5">
                    {pack.default && <Badge tone="accent">Default</Badge>}
                    {isActive && <Badge tone="accent">Active</Badge>}
                  </div>
                </div>

                <div className="flex min-w-0 flex-wrap gap-1.5">
                  <Badge tone="neutral">v{pack.version ?? '1'}</Badge>
                  <Badge tone="neutral">schema {pack.schemaVersion ?? '1'}</Badge>
                  <Badge tone="neutral">{pack.ordering} ordering</Badge>
                </div>

                <MetaRows
                  rows={[
                    { label: 'Commands', value: entry?.commandCount ?? pack.commandCount ?? 0 },
                    { label: 'Variants', value: entry?.variantCount ?? 0 },
                    { label: 'Managers', value: entry?.managerCount ?? 0 },
                    { label: 'Categories', value: entry?.categoryCount ?? 0 },
                    { label: 'Verified commands', value: entry?.verifiedCount ?? 0 },
                    { label: 'Flags', value: entry?.flagCount ?? 0 },
                    ...(pack.updatedAt ? [{ label: 'Updated', value: pack.updatedAt }] : []),
                    ...(pack.appVersion ? [{ label: 'App version', value: pack.appVersion }] : []),
                  ]}
                />

                {pack.changelog && pack.changelog.length > 0 && (
                  <div>
                    <p className="text-count font-semibold uppercase tracking-wide text-ink-3">
                      Changelog
                    </p>
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-body text-ink-2">
                      {pack.changelog.map((entryLine) => (
                        <li key={entryLine}>{entryLine}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {pack.destructiveNote && (
                  <p className="flex items-start gap-1.5 rounded-row border border-warn bg-warn-soft p-3 text-body text-warn">
                    <ShieldAlert size={15} strokeWidth={1.75} aria-hidden="true" className="mt-0.5 shrink-0" />
                    <span>{pack.destructiveNote}</span>
                  </p>
                )}

                <div className="mt-auto flex min-w-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid={`pack-activate-${pack.id}`}
                    onClick={() => onSelect(pack.id)}
                    className="inline-flex h-10 items-center rounded-full bg-ink px-4 text-chip font-semibold text-on-solid transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                  >
                    {isActive ? 'Active pack' : 'Browse this pack'}
                  </button>
                  {pack.source && (
                    <a
                      href={pack.source}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line px-3 text-chip text-ink-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                    >
                      <ExternalLink size={14} strokeWidth={1.75} aria-hidden="true" />
                      Source
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
