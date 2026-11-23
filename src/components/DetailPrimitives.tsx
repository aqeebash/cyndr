import { AlertTriangle, Info } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { CommandText } from './CommandText';
import { CopyButton } from './CopyButton';

interface SectionCardProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  testId?: string;
}

export function SectionCard({
  title,
  description,
  actions,
  children,
  testId,
}: SectionCardProps) {
  return (
    <section
      data-testid={testId}
      className="min-w-0 rounded-card border border-line bg-card p-4 shadow-card"
    >
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-card-title font-semibold text-ink">{title}</h2>
          {description && <p className="mt-1 text-body text-ink-2">{description}</p>}
        </div>
        {actions}
      </div>
      {children && <div className="mt-4 min-w-0">{children}</div>}
    </section>
  );
}

interface FieldProps {
  label: string;
  hint?: string;
  children: ReactNode;
  /** Optional id when the child input needs an explicit association. */
  htmlFor?: string;
}

export function Field({ label, hint, children, htmlFor }: FieldProps) {
  const hintId = htmlFor ? `${htmlFor}-hint` : undefined;
  return (
    <div className="min-w-0">
      <label htmlFor={htmlFor} className="block text-section-label font-semibold text-ink-2">
        {label}
      </label>
      <div className="mt-1.5 min-w-0">{children}</div>
      {hint && (
        <p id={hintId} className="mt-1 text-count text-ink-3">
          {hint}
        </p>
      )}
    </div>
  );
}

export const inputClass =
  'h-11 w-full min-w-0 rounded-xl border border-line bg-bg px-3 text-body text-ink placeholder:text-ink-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';

export const textareaClass =
  'w-full min-w-0 rounded-xl border border-line bg-bg px-3 py-2 font-mono text-body text-ink placeholder:text-ink-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';

interface CodeBlockProps {
  command: string;
  label?: string;
  testId?: string;
  copyTestId?: string;
}

export function CodeBlock({
  command,
  label = 'Command',
  testId,
  copyTestId,
}: CodeBlockProps) {
  return (
    <div
      data-testid={testId}
      className="flex min-w-0 flex-col gap-2 rounded-row border border-line bg-bg p-3 sm:flex-row sm:items-center"
    >
      <code className="min-w-0 flex-1 break-words font-mono text-command text-ink">
        <CommandText text={command} />
      </code>
      <CopyButton command={command} label={`Copy ${label}`} testId={copyTestId} />
    </div>
  );
}

interface NoteListProps {
  title: string;
  items: string[];
  tone?: 'info' | 'warn';
}

export function NoteList({ title, items, tone = 'info' }: NoteListProps) {
  if (items.length === 0) return null;
  const Icon = tone === 'warn' ? AlertTriangle : Info;
  const color = tone === 'warn' ? 'text-warn' : 'text-ink-2';

  return (
    <div className="min-w-0">
      <h3 className={`flex items-center gap-1.5 text-section-label font-semibold ${color}`}>
        <Icon size={14} strokeWidth={1.75} aria-hidden="true" />
        {title}
      </h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-body text-ink-2">
        {items.map((item, index) => (
          <li key={`${index}-${item}`} className="break-words">
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

interface MetaRowsProps {
  rows: Array<{ label: string; value: ReactNode }>;
}

export function MetaRows({ rows }: MetaRowsProps) {
  if (rows.length === 0) return null;
  return (
    <dl className="grid min-w-0 gap-3 sm:grid-cols-2">
      {rows.map((row) => (
        <div key={row.label} className="min-w-0">
          <dt className="text-count font-semibold uppercase tracking-wide text-ink-3">
            {row.label}
          </dt>
          <dd className="mt-0.5 break-words text-body text-ink">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Accessible helper for icon-only buttons in form rows. */
export function VisuallyHidden({ children }: { children: ReactNode }) {
  return <span className="sr-only">{children}</span>;
}

export function EmptyPanel({ title, children }: { title: string; children: ReactNode }) {
  const headingId = useId();
  return (
    <div
      aria-labelledby={headingId}
      className="rounded-card border border-dashed border-line bg-card px-6 py-12 text-center"
    >
      <h2 id={headingId} className="text-card-title font-semibold text-ink">
        {title}
      </h2>
      <div className="mx-auto mt-2 max-w-sm text-body text-ink-2">{children}</div>
    </div>
  );
}
