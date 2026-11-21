import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CommandText } from './CommandText';

describe('CommandText', () => {
  it('highlights any angle-bracket token without changing the text', () => {
    const command = 'llama-cli -m <model.gguf> -p "<prompt>" --port <port> <stop string>';
    const { container } = render(<CommandText text={command} />);

    expect(screen.getAllByTestId('command-placeholder').map((mark) => mark.textContent)).toEqual([
      '<model.gguf>',
      '<prompt>',
      '<port>',
      '<stop string>',
    ]);
    expect(container.textContent).toBe(command);
  });

  it('renders commands with no placeholders unchanged', () => {
    const { container } = render(<CommandText text="npm ci" />);

    expect(screen.queryByTestId('command-placeholder')).not.toBeInTheDocument();
    expect(container.textContent).toBe('npm ci');
  });
});
