import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { managers, tasks } from '../data';
import { sortVariants } from '../search/ranking';
import { TaskCard } from './TaskCard';

const task = tasks.find((candidate) => candidate.id === 'install-frozen');
if (!task) throw new Error('Missing install-frozen fixture');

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
    expect(screen.getByText('Unverified')).toBeInTheDocument();
    expect(screen.getAllByRole('img', { name: /typical speed/i }).length).toBeGreaterThan(0);
    expect(commands).toEqual(
      sortVariants(task.variants, managers).map((variant) => variant.command),
    );

    for (const variant of task.variants) {
      expect(screen.getByText(variant.command)).toBeInTheDocument();
    }
  });

  it('copies exactly the command and shows a brief Copied state', async () => {
    const variant = task.variants[0];

    render(<TaskCard task={task} managers={managers} />);
    fireEvent.click(
      screen.getByRole('button', { name: `Copy ${managerName(variant.manager)} command` }),
    );

    await waitFor(() => expect(writeText).toHaveBeenCalledWith(variant.command));
    expect(await screen.findByText('Copied')).toBeInTheDocument();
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
