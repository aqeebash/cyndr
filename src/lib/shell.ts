export type Shell = 'posix' | 'bash' | 'zsh' | 'powershell' | 'cmd';

export const SHELL_STORAGE_KEY = 'cyndr:shell:v1';

export const SHELLS: Array<{ id: Shell; label: string }> = [
  { id: 'posix', label: 'POSIX sh' },
  { id: 'bash', label: 'Bash' },
  { id: 'zsh', label: 'Zsh' },
  { id: 'powershell', label: 'PowerShell' },
  { id: 'cmd', label: 'Command Prompt' },
];

export function isShell(value: unknown): value is Shell {
  return SHELLS.some((shell) => shell.id === value);
}

export interface QuotedToken {
  text: string;
  /** False when the value cannot be represented safely in this shell. */
  safe: boolean;
}

const POSIX_SIMPLE = /^[A-Za-z0-9_@%+=:,./-]+$/;

function posixToken(value: string): QuotedToken {
  if (value.length === 0) return { text: "''", safe: true };
  if (/[\0\r\n]/.test(value)) return { text: '', safe: false };
  if (POSIX_SIMPLE.test(value)) return { text: value, safe: true };
  return { text: "'" + value.replace(/'/g, "'\\''") + "'", safe: true };
}

function powershellToken(value: string): QuotedToken {
  if (/[\0\r\n]/.test(value)) return { text: '', safe: false };
  if (value.length > 0 && /^[A-Za-z0-9_./:-]+$/.test(value)) return { text: value, safe: true };
  return { text: "'" + value.replace(/'/g, "''") + "'", safe: true };
}

function cmdToken(value: string): QuotedToken {
  // cmd.exe has no general-purpose escape for these characters inside one argument.
  if (/[\0\r\n"%&|<>()^!]/.test(value) || value.endsWith('\\')) {
    return { text: '', safe: false };
  }
  if (value.length > 0 && /^[A-Za-z0-9_.,/:=+-]+$/.test(value)) return { text: value, safe: true };
  return { text: `"${value}"`, safe: true };
}

/** Quote a single argument for the selected shell. Never executes anything. */
export function quoteShellToken(value: string, shell: Shell): QuotedToken {
  switch (shell) {
    case 'powershell':
      return powershellToken(value);
    case 'cmd':
      return cmdToken(value);
    case 'posix':
    case 'bash':
    case 'zsh':
      return posixToken(value);
  }
}

export interface CommandPart {
  text: string;
  /** Literal tokens (flags, operators) are emitted as-is; values are quoted. */
  quote: boolean;
}

/** Join structured parts. Returns null when any value cannot be represented safely. */
export function buildShellCommand(parts: CommandPart[], shell: Shell): string | null {
  const rendered: string[] = [];

  for (const part of parts) {
    if (!part.quote) {
      rendered.push(part.text);
      continue;
    }
    const quoted = quoteShellToken(part.text, shell);
    if (!quoted.safe) return null;
    rendered.push(quoted.text);
  }

  return rendered.join(' ');
}
