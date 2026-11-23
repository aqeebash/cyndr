// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { buildShellCommand, quoteShellToken, type Shell } from './shell';

const shells: Shell[] = ['posix', 'bash', 'zsh', 'powershell', 'cmd'];

describe('shell quoting', () => {
  it('leaves simple tokens untouched in every shell', () => {
    for (const shell of shells) {
      expect(quoteShellToken('nginx:latest', shell)).toEqual({ text: 'nginx:latest', safe: true });
    }
  });

  it('single-quotes POSIX values and escapes embedded quotes', () => {
    expect(quoteShellToken("a b'c", 'posix')).toEqual({ text: "'a b'\\''c'", safe: true });
  });

  it('doubles single quotes for PowerShell', () => {
    expect(quoteShellToken("it's", 'powershell')).toEqual({ text: "'it''s'", safe: true });
  });

  it('rejects unsafe cmd.exe values instead of guessing an escape', () => {
    expect(quoteShellToken('a & b', 'cmd').safe).toBe(false);
    expect(quoteShellToken('a b', 'cmd')).toEqual({ text: '"a b"', safe: true });
  });

  it('builds structured commands and refuses unsafe values', () => {
    const parts = [
      { text: 'docker', quote: false },
      { text: 'run', quote: false },
      { text: '--name', quote: false },
      { text: 'my web', quote: true },
    ];
    expect(buildShellCommand(parts, 'bash')).toBe("docker run --name 'my web'");
    expect(buildShellCommand(parts, 'cmd')).toBe('docker run --name "my web"');
    expect(buildShellCommand([{ text: 'x\ny', quote: true }], 'bash')).toBeNull();
  });
});
