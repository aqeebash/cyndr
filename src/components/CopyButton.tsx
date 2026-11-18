import { Check, Copy } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { copyText } from '../lib/clipboard';

interface CopyButtonProps {
  command: string;
  label?: string;
  variant?: 'quiet' | 'solid';
  testId?: string;
}

export function CopyButton({
  command,
  label = 'Copy command',
  variant = 'quiet',
  testId,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  async function handleCopy(): Promise<void> {
    if (!(await copyText(command))) return;

    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1500);
  }

  const appearance =
    variant === 'solid'
      ? 'border border-ink bg-ink text-on-solid hover:opacity-90'
      : 'border border-line bg-card text-ink hover:bg-panel';

  return (
    <button
      type="button"
      data-testid={testId}
      onClick={handleCopy}
      aria-label={copied ? 'Copied' : label}
      className={`inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full px-3.5 text-chip font-medium panel:h-9 ${appearance} transition duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${copied ? 'scale-95 opacity-90' : ''}`}
    >
      {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
      <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
    </button>
  );
}
