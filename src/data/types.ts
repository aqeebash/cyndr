/** Free-form label from managers.json (package-manager, runtime, version-manager, ...). */
export type ManagerKind = string;

export type PackOrdering = 'speed' | 'listed';

export type Platform = 'linux' | 'macos' | 'windows' | 'bsd' | 'any';
export type CommandSafety = 'read-only' | 'modifying' | 'destructive';
export type VerificationStatus =
  | 'verified-execution'
  | 'verified-docs'
  | 'community'
  | 'unverified'
  | 'deprecated'
  | 'unsupported';
export type VerificationMethod = 'execution' | 'documentation' | 'community' | 'none';

export interface VerificationInfo {
  status: VerificationStatus;
  method?: VerificationMethod;
  testedVersion?: string;
  os?: string;
  source?: string;
  verifiedOn?: string;
  notes?: string;
  environment?: string;
}

export interface VersionInfo {
  introduced?: string;
  deprecated?: string;
  removed?: string;
  lastVerified?: string;
  behavior?: string;
}

export interface CommandArgument {
  id: string;
  label: string;
  kind: 'positional' | 'flag';
  /** Literal token for flags, e.g. '-p' or '--name'. */
  token?: string;
  /** Placeholder shown in generated commands, e.g. '<path>'. */
  placeholder?: string;
  valueType: 'boolean' | 'string' | 'number' | 'enum' | 'list';
  required?: boolean;
  repeatable?: boolean;
  defaultValue?: string | number | boolean;
  acceptedValues?: string[];
  description?: string;
  conflicts?: string[];
  requires?: string[];
}

export interface CommandExample {
  command: string;
  description?: string;
}

export interface Pack {
  id: string;
  name: string;
  description: string;
  ordering: PackOrdering;
  default?: boolean;
  /** Versioned pack metadata for offline distribution. */
  version?: string;
  schemaVersion?: string;
  appVersion?: string;
  updatedAt?: string;
  source?: string;
  commandCount?: number;
  changelog?: string[];
  destructiveNote?: string;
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
  id?: string;
  title?: string;
  explanation?: string;
  syntax?: string;
  positionals?: CommandArgument[];
  options?: CommandArgument[];
  examples?: CommandExample[];
  exampleOutput?: string;
  related?: string[];
  aliases?: string[];
  tags?: string[];
  platforms?: Platform[];
  safety?: CommandSafety;
  maxVerifiedVersion?: string;
  verification?: VerificationInfo;
  version?: VersionInfo;
  docs?: string[];
  notes?: string;
  warnings?: string[];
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
  /** Command name, e.g. "docker run". */
  name?: string;
  subcategory?: string;
  explanation?: string;
  syntax?: string;
  examples?: CommandExample[];
  related?: string[];
  platforms?: Platform[];
  safety?: CommandSafety;
  verification?: VerificationInfo;
  version?: VersionInfo;
  docs?: string[];
  notes?: string;
  warnings?: string[];
}

/** A flag is browsable on its own, independent of a command card. */
export interface Flag {
  id: string;
  pack: string;
  commands: string[];
  short?: string;
  long?: string;
  aliases?: string[];
  description: string;
  explanation?: string;
  argumentType: 'none' | 'string' | 'number' | 'enum' | 'list';
  takesValue: boolean;
  optional: boolean;
  repeatable?: boolean;
  defaultValue?: string;
  acceptedValues?: string[];
  example?: string;
  version?: VersionInfo;
  platforms?: Platform[];
  conflicts?: string[];
  requires?: string[];
  related?: string[];
  verification?: VerificationInfo;
  source?: string;
}
