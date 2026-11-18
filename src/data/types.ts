export type ManagerKind = 'package-manager' | 'runtime' | 'version-manager';

export interface Manager {
  id: string;
  name: string;
  kind: ManagerKind;
  runner: string | null;
  speedRank: number;
  website: string;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  icon: string;
  order: number;
}

export interface Variant {
  manager: string;
  command: string;
  note?: string;
  minVersion?: string;
  caveat?: string;
  speedRank?: number;
}

export interface Task {
  id: string;
  category: string;
  title: string;
  description: string;
  tags: string[];
  aliases: string[];
  verified: boolean;
  variants: Variant[];
}
