import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { managers, tasks } from './data';
import { createBackup, serializeBackup } from './lib/backup';
import { DEFAULT_PREFERENCES } from './lib/preferences';
import { createSnippet } from './lib/snippets';
import { search } from './search';
import { sortVariants } from './search/ranking';

const command = tasks[0]?.variants[0]?.command ?? '';
if (!command) throw new Error('Missing bundled command fixture');

beforeEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove('dark');
});

afterEach(() => {
  document.documentElement.classList.remove('dark');
  vi.restoreAllMocks();
});

describe('search flow', () => {
  it('focuses the search box on launch and filters results as you type', async () => {
    render(<App />);
    const input = screen.getByRole('searchbox', { name: /search tasks/i });

    expect(input).toHaveFocus();

    fireEvent.change(input, { target: { value: 'frozen lockfile' } });

    expect(
      await screen.findByRole('heading', { name: 'Install exactly from the lockfile (CI)' }),
    ).toBeInTheDocument();

    const titles = screen
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent);
    const installIndex = titles.indexOf('Install exactly from the lockfile (CI)');
    const cacheIndex = titles.indexOf('Clear the package cache');

    expect(cacheIndex === -1 || installIndex < cacheIndex).toBe(true);
  });

  it('supports slash, Cmd/Ctrl+K and Escape shortcuts', async () => {
    render(<App />);
    const input = screen.getByRole('searchbox', { name: /search tasks/i });

    fireEvent.change(input, { target: { value: 'bunx' } });
    await screen.findByRole('heading', {
      name: 'Run a package binary without installing it',
    });

    fireEvent.keyDown(input, { key: 'Escape' });
    expect(input).toHaveValue('');
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Clear the package cache' })).toBeInTheDocument(),
    );

    input.blur();
    fireEvent.keyDown(document, { key: '/' });
    expect(input).toHaveFocus();

    input.blur();
    fireEvent.keyDown(document, { key: 'k', metaKey: true });
    expect(input).toHaveFocus();
  });

  it('combines manager and category filters and recovers from an empty result', async () => {
    render(<App />);
    const filters = screen.getByRole('group', { name: /filter by manager/i });

    fireEvent.click(within(filters).getByRole('button', { name: 'Deno' }));
    expect(within(filters).getByRole('button', { name: 'Deno' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    fireEvent.click(screen.getByRole('button', { name: /^Cache & Cleanup/ }));
    expect(screen.getByText('No matching tasks')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /clear filters/i }));

    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Clear the package cache' })).toBeInTheDocument(),
    );
    expect(within(filters).getByRole('button', { name: 'Deno' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });
});

describe('favorites and preferences', () => {
  const firstTask = search('')[0];
  if (!firstTask) throw new Error('No bundled tasks available for tests');

  it('favorites a task and an individual command', async () => {
    const variant = firstTask.variants[0];
    const managerName =
      managers.find((manager) => manager.id === variant.manager)?.name ?? variant.manager;

    render(<App />);

    fireEvent.click(
      screen.getByRole('button', { name: `Add task ${firstTask.title} to favorites` }),
    );
    fireEvent.click(
      screen.getAllByRole('button', {
        name: `Add ${managerName} command for ${firstTask.title} to favorites`,
      })[0],
    );

    expect(screen.getByRole('heading', { name: 'Favorites' })).toBeInTheDocument();
    expect(screen.getByText('Favorite commands')).toBeInTheDocument();
    expect(
      screen.getAllByRole('button', { name: `Remove task ${firstTask.title} from favorites` })
        .length,
    ).toBeGreaterThan(0);
  });

  it('pins a preferred manager to the top of every card', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Pin pnpm' }));

    const firstCard = screen.getAllByRole('article')[0];
    const expected = sortVariants(firstTask.variants, managers, ['pnpm'])[0]?.command;

    expect(firstCard?.querySelector('code')?.textContent).toBe(expected);
  });

  it('switches between light and dark themes', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Dark theme' }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Light theme' }));
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('hides unverified markers when the setting is enabled', () => {
    render(<App />);
    expect(screen.getAllByText('Unverified').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('checkbox', { name: /hide unverified/i }));

    expect(screen.queryByText('Unverified')).not.toBeInTheDocument();
  });
});

describe('custom commands and backup', () => {
  it('creates, edits, and deletes a user command', () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Add command' }));

    fireEvent.change(screen.getByLabelText('Title'), {
      target: { value: 'My local command' },
    });
    fireEvent.change(screen.getByLabelText('Command'), { target: { value: command } });
    fireEvent.change(screen.getByLabelText('Note (optional)'), {
      target: { value: 'A note from me' },
    });
    fireEvent.change(screen.getByLabelText('Tags (optional, comma separated)'), {
      target: { value: 'local, backup' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save command' }));

    expect(screen.getByRole('heading', { name: 'My local command' })).toBeInTheDocument();
    expect(screen.getByText('User-made')).toBeInTheDocument();
    expect(screen.getByText('A note from me')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Edit My local command' }));
    fireEvent.change(screen.getByLabelText('Title'), {
      target: { value: 'Renamed local command' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(screen.getByRole('heading', { name: 'Renamed local command' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Delete Renamed local command' }));

    expect(confirm).toHaveBeenCalled();
    expect(
      screen.queryByRole('heading', { name: 'Renamed local command' }),
    ).not.toBeInTheDocument();
  });

  it('shows a clear error for a bad backup file', async () => {
    render(<App />);
    const input = screen.getByLabelText('Backup JSON file');

    fireEvent.change(input, {
      target: { files: [new File(['{bad'], 'bad.json', { type: 'application/json' })] },
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(/not valid JSON/);
  });

  it('asks before replacing data with a valid backup', async () => {
    const snippet = createSnippet({ title: 'Imported command', command, tags: [] });
    const backup = createBackup({ ...DEFAULT_PREFERENCES, theme: 'dark' }, [snippet]);

    render(<App />);
    fireEvent.change(screen.getByLabelText('Backup JSON file'), {
      target: {
        files: [new File([serializeBackup(backup)], 'backup.json', { type: 'application/json' })],
      },
    });

    const dialog = await screen.findByRole('alertdialog');
    expect(screen.getByRole('button', { name: 'Dark theme' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );

    fireEvent.click(within(dialog).getByRole('button', { name: 'Replace all' }));

    expect(screen.getByRole('button', { name: 'Dark theme' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('heading', { name: 'Imported command' })).toBeInTheDocument();
  });
});
