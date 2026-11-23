import type { VersionInfo } from '../data/types';

export type CompatibilityState =
  | 'verified-selected'
  | 'verified-other'
  | 'unsupported'
  | 'deprecated'
  | 'removed'
  | 'unknown';

export interface CompatibilityView {
  state: CompatibilityState;
  label: string;
  detail: string;
}

function parts(version: string): number[] {
  return version
    .replace(/^v/i, '')
    .split(/[.\-+]/)
    .map((part) => Number.parseInt(part, 10))
    .filter((part) => Number.isFinite(part));
}

function compare(left: string, right: string): number {
  const a = parts(left);
  const b = parts(right);
  const length = Math.max(a.length, b.length);
  for (let index = 0; index < length; index += 1) {
    const difference = (a[index] ?? 0) - (b[index] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

/**
 * Compare a user-selected tool version with the recorded metadata.
 * Unknown compatibility is reported explicitly instead of assuming support.
 */
export function versionCompatibility(
  version: VersionInfo | undefined,
  selected: string | undefined,
  legacyLastVerified?: string,
): CompatibilityView {
  const lastVerified = version?.lastVerified ?? legacyLastVerified;
  const selectedVersion = selected?.trim();
  const info = version ?? {};

  if (!selectedVersion || parts(selectedVersion).length === 0) {
    return {
      state: 'unknown',
      label: 'Version not selected',
      detail: 'Select a tool version to see whether this entry was verified for it.',
    };
  }
  if (info.removed && compare(selectedVersion, info.removed) >= 0) {
    return {
      state: 'removed',
      label: `Removed in ${info.removed}`,
      detail: 'This syntax no longer applies to the selected version.',
    };
  }
  if (info.deprecated && compare(selectedVersion, info.deprecated) >= 0) {
    return {
      state: 'deprecated',
      label: `Deprecated since ${info.deprecated}`,
      detail: 'Still present, but an alternative should be preferred.',
    };
  }
  if (info.introduced && compare(selectedVersion, info.introduced) < 0) {
    return {
      state: 'unsupported',
      label: `Introduced in ${info.introduced}`,
      detail: 'This syntax is not available in the selected version.',
    };
  }
  if (lastVerified && compare(selectedVersion, lastVerified) === 0) {
    return {
      state: 'verified-selected',
      label: `Verified for ${selectedVersion}`,
      detail: 'The selected version matches the last verified version.',
    };
  }
  if (lastVerified) {
    return {
      state: 'verified-other',
      label: `Last verified for ${lastVerified}`,
      detail: 'Compatibility with the selected version has not been confirmed.',
    };
  }

  return {
    state: 'unknown',
    label: 'Compatibility unknown',
    detail: 'No version metadata is recorded for this entry.',
  };
}
