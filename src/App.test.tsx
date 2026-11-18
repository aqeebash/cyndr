import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import App from './App';
import { managers } from './data';
import { search } from './search';
import { sortVariants } from './search/ranking';

beforeEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove('dark');
});

afterEach(() => {
  document.documentElement.classList.remove('dark');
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
