import {
  Blocks,
  BookMarked,
  FolderOpen,
  Hammer,
  ListTree,
  Search,
  Settings2,
  SquareTerminal,
  Star,
  Workflow,
  type LucideIcon,
} from 'lucide-react';
import type { AppView } from '../hooks/useHashView';
import { AppLogo } from './AppLogo';

export type RailItem = Exclude<AppView, 'command'>;

interface IconRailProps {
  active: RailItem;
  onNavigate: (item: RailItem) => void;
  onLogoClick: () => void;
}

const items: Array<{ id: RailItem; label: string; Icon: LucideIcon; testId: string }> = [
  { id: 'browse', label: 'Browse', Icon: Search, testId: 'rail-browse' },
  { id: 'favorites', label: 'Favorites', Icon: Star, testId: 'rail-favorites' },
  { id: 'mine', label: 'My commands', Icon: SquareTerminal, testId: 'rail-mine' },
  { id: 'flags', label: 'Flag explorer', Icon: ListTree, testId: 'rail-flags' },
  { id: 'builder', label: 'Command builder', Icon: Hammer, testId: 'rail-builder' },
  { id: 'templates', label: 'Templates', Icon: BookMarked, testId: 'rail-templates' },
  { id: 'collections', label: 'Collections', Icon: FolderOpen, testId: 'rail-collections' },
  { id: 'workflows', label: 'Workflows', Icon: Workflow, testId: 'rail-workflows' },
  { id: 'packs', label: 'Packs', Icon: Blocks, testId: 'rail-packs' },
  { id: 'settings', label: 'Settings', Icon: Settings2, testId: 'rail-settings' },
];

export function IconRail({ active, onNavigate, onLogoClick }: IconRailProps) {
  return (
    <nav
      aria-label="Main navigation"
      className="flex h-full w-[72px] shrink-0 flex-col items-center gap-4 overflow-y-auto border-r border-line py-4"
    >
      <button
        type="button"
        data-testid="rail-logo"
        aria-label="Cyndr home"
        title="Browse all commands"
        onClick={onLogoClick}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-ink text-on-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <AppLogo />
      </button>

      <div className="flex flex-col gap-1.5">
        {items.map(({ id, label, Icon, testId }) => (
          <button
            key={id}
            type="button"
            data-testid={testId}
            aria-label={label}
            aria-current={active === id ? 'page' : undefined}
            title={label}
            onClick={() => onNavigate(id)}
            className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
              active === id
                ? 'bg-ink text-on-solid'
                : 'text-ink-2 hover:bg-card hover:text-ink'
            }`}
          >
            <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        ))}
      </div>
    </nav>
  );
}
