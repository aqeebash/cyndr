/** Free-form label from managers.json (package-manager, runtime, version-manager, ...). */
export type ManagerKind = string;

export type PackOrdering = 'speed' | 'listed';

export interface Pack {
  id: string;
  name: string;
  description: string;
  ordering: PackOrdering;
  default?: boolean;
}

export interface Manager {
  id: string;
  name: string;
  kind: ManagerKind;
  runner: string | null;
  speedRank: number;
  website: string;
  packs: string[];
}

export interface Category {
  id: string;
  name: string;
  description: string;
  icon: string;
  order: number;
  pack: string;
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
  /** ISO date the task was last checked against official docs. */
  verifiedOn?: string;
  variants: Variant[];
}
