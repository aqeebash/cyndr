import { Fragment } from 'react';

/** Matches any placeholder token, e.g. <pkg>, <model.gguf>, <port>, <stop string>. */
export const PLACEHOLDER_PATTERN = /(<[^<>]+>)/g;
const IS_PLACEHOLDER = /^<[^<>]+>$/;

interface CommandTextProps {
  text: string;
}

/** Highlights placeholders for display only; callers still copy the raw command string. */
export function CommandText({ text }: CommandTextProps) {
  const parts = text.split(PLACEHOLDER_PATTERN);

  return (
    <>
      {parts.map((part, index) =>
        IS_PLACEHOLDER.test(part) ? (
          <mark
            key={`${index}-${part}`}
            data-testid="command-placeholder"
            className="rounded bg-accent-soft px-0.5 text-accent-ink"
          >
            {part}
          </mark>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </>
  );
}
