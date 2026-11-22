import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { managers } from '../data';
import type { Task } from '../data/types';
import { TaskListRow } from './TaskListRow';

const longToken = 'a'.repeat(220);
const longCommand = `bun install --token=${longToken}`;
const longTitle = `Install ${'a very long task title '.repeat(9)}`;
const shortCommand = 'npm i';

function task(id: string, title: string, command: string): Task {
  return {
    id,
    category: 'install',
    title,
    description: `Description for ${title}`,
    tags: [],
    aliases: [],
    verified: false,
    variants: [{ manager: 'bun', command }],
  };
}

const rowClass = ['list-row', 'w-full', 'max-w-full', 'box-border'];

describe('TaskListRow layout', () => {
  it('gives long and short rows an identical truncating column structure', () => {
    const { container } = render(
      <div data-testid="commands-area" className="commands-area">
        <TaskListRow task={task('long', longTitle, longCommand)} managers={managers} />
        <TaskListRow task={task('short', 'Short title', shortCommand)} managers={managers} />
        <TaskListRow
          task={task('placeholder', 'Install with placeholder', `npm trust github <pkg> --file ${longToken}`)}
          managers={managers}
        />
      </div>,
    );

    const rows = screen.getAllByTestId('task-row');
    expect(rows).toHaveLength(3);

    for (const row of rows) {
      for (const className of rowClass) expect(row).toHaveClass(className);
      // jsdom does not compute layout, so also assert the classes that enforce it.
      expect(row.scrollWidth).toBeLessThanOrEqual(row.clientWidth);
      expect(row.querySelector('.list-row__command')).toHaveClass(
        'min-w-0',
        'overflow-hidden',
        'text-ellipsis',
        'whitespace-nowrap',
      );
      expect(row.querySelector('.list-row__actions')).toBeInTheDocument();
    }

    const title = container.querySelector<HTMLElement>('.list-row__title');
    const description = container.querySelector<HTMLElement>('.list-row__description');
    expect(title).toHaveAttribute('title', longTitle);
    expect(description).toHaveAttribute('title', `Description for ${longTitle}`);

    const commands = [...container.querySelectorAll<HTMLElement>('.list-row__command')];
    expect(commands.map((command) => command.getAttribute('title'))).toEqual([
      longCommand,
      shortCommand,
      `npm trust github <pkg> --file ${longToken}`,
    ]);

    for (const mark of screen.getAllByTestId('command-placeholder')) {
      expect(mark).not.toHaveClass('inline-block');
    }
  });

  it('wraps expanded commands instead of truncating them', () => {
    render(
      <div data-testid="commands-area" className="commands-area">
        <TaskListRow task={task('long', longTitle, longCommand)} managers={managers} />
      </div>,
    );

    const row = screen.getByTestId('task-row');
    fireEvent.click(within(row).getByRole('button', { expanded: false }));

    const details = document.getElementById(
      within(row).getByRole('button', { expanded: true }).getAttribute('aria-controls') ?? '',
    );
    expect(details).toHaveClass('list-row__details');
    expect(details?.querySelector('.variant-row')).toHaveClass('variant-row', 'min-w-0');
    expect(details?.querySelector('.variant-row__command')).toHaveClass(
      'variant-row__command--wrap',
      'min-w-0',
      'overflow-hidden',
    );
  });
});
