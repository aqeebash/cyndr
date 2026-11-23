import { createElement, type ReactElement } from 'react';
import {
  Boxes,
  Container,
  Download,
  Folder,
  Hammer,
  HardDrive,
  Hexagon,
  Layers,
  Layers3,
  Link as LinkIcon,
  Network,
  PackagePlus,
  Play,
  RefreshCw,
  Scale,
  Search as SearchIcon,
  Server,
  Settings,
  ShieldCheck,
  Ship,
  ShipWheel,
  Sparkles,
  Terminal,
  Trash2,
  Upload,
  Workflow,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

const icons: Record<string, LucideIcon> = {
  container: Container,
  ship: Ship,
  'layers-3': Layers3,
  boxes: Boxes,
  network: Network,
  'ship-wheel': ShipWheel,
  'hard-drive': HardDrive,
  workflow: Workflow,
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
