// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { describeVerification, verificationFor } from './verification';

describe('verification', () => {
  it('treats legacy boolean data as documentation verification, never execution', () => {
    const info = verificationFor(undefined, true, '2026-11-20');
    expect(info.status).toBe('verified-docs');
    expect(info.method).toBe('documentation');
    expect(describeVerification(info).rows).toEqual(
      expect.arrayContaining([{ label: 'Last checked', value: '2026-11-20' }]),
    );
  });

  it('distinguishes execution verification from documentation verification', () => {
    const executed = describeVerification({
      status: 'verified-execution',
      method: 'execution',
      testedVersion: '28.5.1',
      os: 'linux',
      verifiedOn: '2026-11-23',
    });
    expect(executed.label).toBe('Verified by execution');
    expect(executed.rows).toEqual(
      expect.arrayContaining([{ label: 'Tested version', value: '28.5.1' }]),
    );

    const docs = describeVerification({ status: 'verified-docs' });
    expect(docs.label).toBe('Verified against docs');
    expect(docs.explanation).toMatch(/not run locally/);
  });

  it('falls back to unverified', () => {
    expect(verificationFor(undefined, false).status).toBe('unverified');
  });
});
