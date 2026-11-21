import { createElement, type ReactElement } from 'react';
import {
  Download,
  Folder,
  Hammer,
  Hexagon,
  Layers,
  Link as LinkIcon,
  PackagePlus,
  Play,
  RefreshCw,
  Scale,
  Search as SearchIcon,
  Server,
  Settings,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trash2,
  Upload,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

const icons: Record<string, LucideIcon> = {
  download: Download,
  'package-plus': PackagePlus,
  'refresh-cw': RefreshCw,
  play: Play,
  terminal: Terminal,
  sparkles: Sparkles,
  'trash-2': Trash2,
  'shield-check': ShieldCheck,
  search: SearchIcon,
  layers: Layers,
  upload: Upload,
  link: LinkIcon,
  settings: Settings,
  wrench: Wrench,
  hexagon: Hexagon,
  hammer: Hammer,
  server: Server,
  scale: Scale,
};

/** Unknown or missing icon names always fall back to a generic folder. */
export function categoryIcon(name?: string): LucideIcon {
  return (name && icons[name]) || Folder;
}

export function categoryIconElement(name?: string, size = 18): ReactElement {
  return createElement(categoryIcon(name), {
    size,
    strokeWidth: 1.75,
    'aria-hidden': true,
  });
}
