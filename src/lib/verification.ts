import type { VerificationInfo, VerificationStatus } from '../data/types';

export interface VerificationView {
  status: VerificationStatus;
  label: string;
  tone: 'neutral' | 'accent' | 'warn' | 'dashed';
  explanation: string;
  rows: Array<{ label: string; value: string }>;
}

const LABELS: Record<VerificationStatus, string> = {
  'verified-execution': 'Verified by execution',
  'verified-docs': 'Verified against docs',
  community: 'Community verified',
  unverified: 'Unverified',
  deprecated: 'Deprecated',
  unsupported: 'Unsupported / removed',
};

const EXPLANATIONS: Record<VerificationStatus, string> = {
  'verified-execution':
    'This command was run in an appropriate environment. The tested version and operating system are recorded below.',
  'verified-docs':
    'The syntax was checked against the linked official documentation. It was not run locally.',
  community: 'Other users reported that this command works. Treat it as a hint, not a guarantee.',
  unverified: 'No verification record is available yet. Check the official docs before relying on it.',
  deprecated: 'The tool or syntax is deprecated. Prefer an alternative where one exists.',
  unsupported: 'The tool or syntax was removed or is not supported in the selected version.',
};

const TONES: Record<VerificationStatus, VerificationView['tone']> = {
  'verified-execution': 'accent',
  'verified-docs': 'accent',
  community: 'neutral',
  unverified: 'dashed',
  deprecated: 'warn',
  unsupported: 'warn',
};

/** Backward-compatible view: legacy boolean data is treated as documentation verification. */
export function verificationFor(
  verification: VerificationInfo | undefined,
  legacyVerified?: boolean,
  legacyVerifiedOn?: string,
): VerificationInfo {
  if (verification) return verification;
  if (legacyVerified) {
    return {
      status: 'verified-docs',
      method: 'documentation',
      verifiedOn: legacyVerifiedOn,
      notes: 'Checked against official documentation in the bundled data pass.',
    };
  }
  return { status: 'unverified' };
}

export function describeVerification(info: VerificationInfo): VerificationView {
  const rows: VerificationView['rows'] = [];

  if (info.testedVersion) rows.push({ label: 'Tested version', value: info.testedVersion });
  if (info.os) rows.push({ label: 'Operating system', value: info.os });
  if (info.environment) rows.push({ label: 'Environment', value: info.environment });
  if (info.method) rows.push({ label: 'Method', value: methodLabel(info.method) });
  if (info.verifiedOn) rows.push({ label: 'Last checked', value: info.verifiedOn });
  if (info.notes) rows.push({ label: 'Notes', value: info.notes });
  if (info.source) rows.push({ label: 'Documentation', value: info.source });
  if (rows.length === 0) rows.push({ label: 'Record', value: 'No additional metadata recorded.' });

  return {
    status: info.status,
    label: LABELS[info.status],
    tone: TONES[info.status],
    explanation: EXPLANATIONS[info.status],
    rows,
  };
}

function methodLabel(method: NonNullable<VerificationInfo['method']>): string {
  switch (method) {
    case 'execution':
      return 'Executed in a test environment';
    case 'documentation':
      return 'Compared with official documentation';
    case 'community':
      return 'Community report';
    case 'none':
      return 'No verification performed';
  }
}
