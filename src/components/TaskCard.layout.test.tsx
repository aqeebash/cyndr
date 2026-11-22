import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { managers } from '../data';
import type { Task } from '../data/types';
import { TaskCard } from './TaskCard';

const longCommand = `npm${'x'.repeat(250)}`;
const shortCommand = 'npm i';

const task: Task = {
  id: 'card-layout',
  category: 'install',
  title: 'Card layout fixture',
  description: 'A description that is long enough to be clamped when the card is narrow.',
  tags: [],
  aliases: [],
  verified: true,
  variants: [
    { manager: 'npm', command: longCommand },
    { manager: 'bun', command: shortCommand },
  ],
};

describe('TaskCard layout', () => {
  it('puts a compact, ellipsized command on its own full-width row', () => {
    const { container } = render(<TaskCard task={task} managers={managers} />);

    const commands = [...container.querySelectorAll<HTMLElement>('.variant-row__command')];
    expect(commands).toHaveLength(2);
    const long = commands.find((command) => command.getAttribute('title') === longCommand);
    const short = commands.find((command) => command.getAttribute('title') === shortCommand);
    expect(long).toHaveClass(
      'variant-row__command',
      'variant-row__command--compact',
      'min-w-0',
      'overflow-hidden',
      'text-ellipsis',
      'whitespace-nowrap',
    );
    expect(short).toHaveAttribute('title', shortCommand);

    for (const command of commands) {
      const row = command.closest('.variant-row');
      expect(row).toHaveClass('variant-row', 'min-w-0');
      expect(command.parentElement).toBe(row);
      expect(command.previousElementSibling).toHaveClass('variant-row__header');
      expect(command.closest('.variant-row__header')).toBeNull();
    }

    expect(screen.getByTitle(task.title)).toHaveClass('task-card__title');
    expect(screen.getByTitle(task.description)).toBeInTheDocument();
  });

  it('expands a card command into a wrapping row without changing the row structure', () => {
    const { container } = render(<TaskCard task={task} managers={managers} />);
    const command = container.querySelector<HTMLElement>('.variant-row__command');
    if (!command) throw new Error('Missing command fixture');

    fireEvent.click(screen.getAllByRole('button', { name: 'Expand command' })[0]);

    expect(command).toHaveClass('variant-row__command--wrap');
    expect(command).not.toHaveClass('variant-row__command--compact');
    expect(command.parentElement).toHaveClass('variant-row');
  });

  it('limits compact cards to two variants and reveals the rest wrapped', () => {
    const note = 'A note that is clamped while compact.';
    const manyVariants: Task = {
      ...task,
      id: 'many-variants',
      variants: [
        { manager: 'npm', command: 'npm i', note },
        { manager: 'pnpm', command: 'pnpm i', note },
        { manager: 'yarn', command: 'yarn install', note },
        { manager: 'bun', command: 'bun install', note },
      ],
    };
    const { container } = render(<TaskCard task={manyVariants} managers={managers} />);
    const toggle = screen.getByTestId('show-variants-many-variants');
    const detail = container.querySelector<HTMLElement>('.variant-row__details p');

    expect(container.querySelectorAll('.variant-row__command')).toHaveLength(2);
    expect(container.querySelectorAll('.variant-row__command--compact')).toHaveLength(2);
    expect(detail).toHaveClass('line-clamp-1');
    expect(detail).toHaveAttribute('title', note);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveTextContent('Show 2 more variants');

    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(container.querySelectorAll('.variant-row__command')).toHaveLength(4);
    expect(container.querySelectorAll('.variant-row__command--wrap')).toHaveLength(4);
    expect(detail).not.toHaveClass('line-clamp-1');
  });
});
