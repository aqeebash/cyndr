import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';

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
