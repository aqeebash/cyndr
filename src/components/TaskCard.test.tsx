import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { managers, tasks } from '../data';
import { sortVariants } from '../search/ranking';
import { TaskCard } from './TaskCard';

const task = tasks.find((candidate) => candidate.id === 'install-frozen');
if (!task) throw new Error('Missing install-frozen fixture');
const visibleVariant = sortVariants(task.variants, managers)[0];
if (!visibleVariant) throw new Error('Missing visible command fixture');

const writeText = vi.fn(() => Promise.resolve());
const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
const originalExecCommand = Object.getOwnPropertyDescriptor(document, 'execCommand');

function managerName(id: string): string {
  return managers.find((manager) => manager.id === id)?.name ?? id;
}

describe('TaskCard', () => {
  beforeEach(() => {
    writeText.mockClear();
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
  });

  afterEach(() => {
    if (originalClipboard) Object.defineProperty(navigator, 'clipboard', originalClipboard);
    else Reflect.deleteProperty(navigator, 'clipboard');

    if (originalExecCommand) Object.defineProperty(document, 'execCommand', originalExecCommand);
    else Reflect.deleteProperty(document, 'execCommand');
  });

  it('renders task details and variants sorted by typical speed', () => {
    const { container } = render(<TaskCard task={task} managers={managers} />);
    const commands = [...container.querySelectorAll('code')].map((code) => code.textContent);

    expect(screen.getByRole('heading', { name: task.title })).toBeInTheDocument();
    expect(screen.getByText(task.description)).toBeInTheDocument();
    expect(screen.getByText('Verified')).toHaveAttribute('title', 'Verified on 2026-11-20');
    expect(screen.getAllByRole('img', { name: /typical speed/i }).length).toBeGreaterThan(0);
    const visibleVariants = sortVariants(task.variants, managers).slice(0, 2);
    expect(commands).toEqual(visibleVariants.map((variant) => variant.command));

    for (const variant of visibleVariants) {
      expect(screen.getByText(variant.command)).toBeInTheDocument();
    }
  });

  it('copies exactly the command and shows a brief Copied state', async () => {
    render(<TaskCard task={task} managers={managers} />);
    fireEvent.click(
      screen.getByRole('button', { name: `Copy ${managerName(visibleVariant.manager)} command` }),
    );

    await waitFor(() => expect(writeText).toHaveBeenCalledWith(visibleVariant.command));
    expect(await screen.findByText('Copied')).toBeInTheDocument();
  });

  it('highlights placeholders but copies the raw command', async () => {
    const command = 'npm run <script> -- --tokens <tokens>';
    const placeholderTask = {
      ...task,
      variants: [{ manager: 'npm', command }],
    };

    render(<TaskCard task={placeholderTask} managers={managers} />);
    expect(screen.getAllByTestId('command-placeholder').map((mark) => mark.textContent)).toEqual([
      '<script>',
      '<tokens>',
    ]);

    fireEvent.click(screen.getByRole('button', { name: 'Copy npm command' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(command));
  });

  it('falls back to execCommand when the clipboard API is unavailable', async () => {
    const execCommand = vi.fn(() => true);
    Reflect.deleteProperty(navigator, 'clipboard');
    Object.defineProperty(document, 'execCommand', { configurable: true, value: execCommand });

    render(<TaskCard task={task} managers={managers} />);
    fireEvent.click(screen.getAllByRole('button', { name: /^Copy / })[0]);

    await waitFor(() => expect(execCommand).toHaveBeenCalledWith('copy'));
    expect(await screen.findByText('Copied')).toBeInTheDocument();
    expect(writeText).not.toHaveBeenCalled();
  });
});
