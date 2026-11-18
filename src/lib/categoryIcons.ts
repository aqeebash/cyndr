import { createElement, type ReactElement } from 'react';
import {
  Download,
  Layers,
  Link as LinkIcon,
  List,
  PackagePlus,
  Play,
  RefreshCw,
  Search as SearchIcon,
  Settings,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trash2,
  Upload,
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
};

export function categoryIcon(name: string): LucideIcon {
  return icons[name] ?? List;
}

export function categoryIconElement(name: string, size = 18): ReactElement {
  return createElement(categoryIcon(name), {
    size,
    strokeWidth: 1.75,
    'aria-hidden': true,
  });
}
