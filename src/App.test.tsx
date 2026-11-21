import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { managers, tasks } from './data';
import { createBackup, serializeBackup } from './lib/backup';
import { DEFAULT_PREFERENCES, STORAGE_KEY } from './lib/preferences';
import { createSnippet } from './lib/snippets';
import { search } from './search';

const command = tasks[0]?.variants[0]?.command ?? '';
if (!command) throw new Error('Missing bundled command fixture');
const firstTask = search('')[0];
if (!firstTask) throw new Error('No bundled tasks available for tests');

let restoreMatchMedia: (() => void) | null = null;

function mockNarrowViewport(): void {
  const original = window.matchMedia;
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: (query: string): MediaQueryList => ({
      matches: query === '(max-width: 1099px)',
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => true,
    }),
  });
  restoreMatchMedia = () => {
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: original });
  };
}

beforeEach(() => {
  localStorage.clear();
  window.location.hash = '#/browse';
});

afterEach(() => {
  vi.restoreAllMocks();
  restoreMatchMedia?.();
  restoreMatchMedia = null;
});

describe('search flow', () => {
  it('focuses the search box on launch and filters as you type', async () => {
    render(<App />);
    const input = screen.getByRole('searchbox', { name: /search tasks/i });

    expect(input).toHaveFocus();

    fireEvent.change(input, { target: { value: 'frozen lockfile' } });
    expect(
      await screen.findByRole('heading', { name: 'Install exactly from the lockfile (CI)' }),
    ).toBeInTheDocument();
  });

  it('supports slash, Cmd/Ctrl+K and Escape shortcuts', async () => {
    render(<App />);
    const input = screen.getByRole('searchbox', { name: /search tasks/i });

    fireEvent.change(input, { target: { value: 'bunx' } });
    await screen.findByRole('heading', { name: 'Run a package binary without installing it' });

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

  it('renders variants and counts from the single selector', () => {
    render(<App />);
    screen.getByRole('group', { name: /filter by manager/i });
    const allChip = screen.getByTestId('chip-all');
    const sidebarAll = screen.getByTestId('category-all');
    const resultCount = screen.getByText(/\d+ results?/).textContent ?? '';
    const count = resultCount.match(/\d+/)?.[0] ?? '';

    expect(allChip).toHaveTextContent(count);
    expect(sidebarAll).toHaveTextContent(count);

    fireEvent.click(screen.getByTestId('chip-npm'));
    expect(screen.getByTestId('chip-npm')).toHaveAttribute('aria-pressed', 'true');
    const commands = screen
      .getAllByTestId('task-card')
      .flatMap((card) => [...card.querySelectorAll('code')].map((code) => code.textContent ?? ''));
    expect(commands.length).toBeGreaterThan(0);
    expect(commands.some((text) => text.startsWith('bun '))).toBe(false);

    fireEvent.click(allChip);
    expect(
      screen
        .getAllByTestId('task-card')
        .flatMap((card) => [...card.querySelectorAll('code')].map((code) => code.textContent ?? ''))
        .some((text) => text.startsWith('bun ')),
    ).toBe(true);
  });

  it('combines manager and category filters and clears them all', async () => {
    render(<App />);
    const filters = within(screen.getByRole('group', { name: /filter by manager/i }));

    fireEvent.click(filters.getByRole('button', { name: 'Deno' }));
    fireEvent.click(screen.getByRole('button', { name: /^Cache & Cleanup/ }));
    expect(screen.getByText('No matching commands')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('clear-filters'));
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Clear the package cache' })).toBeInTheDocument(),
    );
    expect(filters.getByRole('button', { name: 'Deno' })).toHaveAttribute('aria-pressed', 'false');
  });
});

describe('views and filters', () => {
  it('does not render the Your managers section', () => {
    render(<App />);

    expect(screen.queryByRole('heading', { name: 'Your managers' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Pin / })).not.toBeInTheDocument();
    expect(screen.getByTestId('chip-all')).toBeInTheDocument();
  });

  it('switches between all, verified and unverified commands', () => {
    render(<App />);
    const all = screen.getByTestId('verified-all');
    const verified = screen.getByTestId('verified-only');
    const unverified = screen.getByTestId('unverified-only');

    expect(all).toHaveAttribute('aria-checked', 'true');
    expect(screen.getAllByTestId('task-card').length).toBeGreaterThan(0);

    fireEvent.click(verified);
    expect(verified).toHaveAttribute('aria-checked', 'true');
    expect(screen.getAllByTestId('task-card').length).toBeGreaterThan(0);
    expect(screen.queryByText(/unverified — check the official docs/)).not.toBeInTheDocument();

    fireEvent.click(unverified);
    expect(unverified).toHaveAttribute('aria-checked', 'true');
    expect(screen.getAllByTestId('task-card').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/unverified — check the official docs/).length).toBeGreaterThan(0);

    fireEvent.click(all);
    expect(all).toHaveAttribute('aria-checked', 'true');
  });

  it('switches between cards and list and persists the choice', () => {
    const first = render(<App />);

    fireEvent.click(screen.getByTestId('view-list'));
    expect(screen.queryAllByTestId('task-card')).toHaveLength(0);
    expect(screen.getAllByTestId('task-row').length).toBeGreaterThan(0);

    const row = screen.getAllByTestId('task-row')[0];
    const toggle = within(row).getByRole('button', { expanded: false });
    fireEvent.click(toggle);
    expect(within(row).getByRole('button', { expanded: true })).toBeInTheDocument();

    first.unmount();
    render(<App />);
    expect(screen.queryAllByTestId('task-card')).toHaveLength(0);
    expect(screen.getAllByTestId('task-row').length).toBeGreaterThan(0);
  });

  it('keeps the filter bar sticky and expands list rows by row click or keyboard', () => {
    render(<App />);

    expect(screen.getByTestId('sticky-filters')).toHaveClass('sticky');
    expect(document.querySelector('.task-grid')).toHaveAttribute('data-view', 'cards');

    fireEvent.click(screen.getByTestId('view-list'));
    expect(document.querySelector('.task-grid')).toHaveAttribute('data-view', 'list');

    const rows = screen.getAllByTestId('task-row');
    const firstToggle = within(rows[0] as HTMLElement).getByRole('button', { expanded: false });
    fireEvent.keyDown(firstToggle, { key: 'ArrowDown' });
    expect(within(rows[1] as HTMLElement).getByRole('button', { expanded: false })).toHaveFocus();

    fireEvent.click(rows[1] as HTMLElement);
    expect(within(rows[1] as HTMLElement).getByRole('button', { expanded: true })).toBeInTheDocument();
    expect(
      within(rows[1] as HTMLElement).getAllByRole('img', { name: /typical speed/i }).length,
    ).toBeGreaterThan(0);
  });

  it('switches rail views and updates the hash; no settings or theme controls exist', () => {
    render(<App />);

    expect(screen.getByTestId('rail-browse')).toHaveAttribute('aria-current', 'page');

    fireEvent.click(screen.getByTestId('rail-favorites'));
    expect(window.location.hash).toBe('#/favorites');
    expect(screen.getByRole('heading', { level: 1, name: 'Favorites' })).toBeInTheDocument();
    expect(screen.getByText(/Nothing starred yet/)).toBeInTheDocument();
    expect(screen.getByTestId('rail-favorites')).toHaveAttribute('aria-current', 'page');

    fireEvent.click(screen.getByTestId('rail-mine'));
    expect(window.location.hash).toBe('#/mine');
    expect(screen.getByRole('heading', { level: 1, name: 'My commands' })).toBeInTheDocument();
    expect(screen.getByText(/No commands yet/)).toBeInTheDocument();
    expect(screen.getByTestId('rail-mine')).toHaveAttribute('aria-current', 'page');

    fireEvent.click(screen.getByTestId('rail-browse'));
    expect(window.location.hash).toBe('#/browse');
    expect(screen.queryByRole('button', { name: /theme/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /settings/i })).not.toBeInTheDocument();
    expect(screen.queryByText('Settings')).not.toBeInTheDocument();
    expect(document.documentElement).not.toHaveAttribute('data-theme');
  });

  it('orders the right panel cards and closes the speed popover with focus restored', async () => {
    render(<App />);

    const favoritesCard = document.getElementById('favorites-panel');
    const addCard = document.getElementById('add-command-card');
    if (!favoritesCard || !addCard) throw new Error('Right panel cards are missing');
    expect(favoritesCard.compareDocumentPosition(addCard) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    const info = screen.getByTestId('speed-info');
    fireEvent.click(info);
    expect(screen.getByRole('dialog')).toHaveTextContent(/Real performance varies/i);

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(info).toHaveFocus());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('does not crash on old stored preferences', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ theme: 'light', hideUnverified: true, view: 'cards' }),
    );

    render(<App />);
    expect(screen.getByTestId('verified-all')).toHaveAttribute('aria-checked', 'true');
    expect(screen.getAllByTestId('task-card').length).toBeGreaterThan(0);
  });
});

describe('packs', () => {
  it('defaults to the JavaScript pack and hides other packs', () => {
    render(<App />);

    expect(screen.getByTestId('pack-js')).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByTestId('category-install')).toBeInTheDocument();
    expect(screen.queryByTestId('category-llama-run')).not.toBeInTheDocument();
    expect(screen.queryByTestId('chip-llama')).not.toBeInTheDocument();
    expect(screen.queryByTestId('chip-create-next-app')).not.toBeInTheDocument();
  });

  it('switches packs, derives chips from visible tasks and persists the choice', () => {
    const first = render(<App />);

    fireEvent.click(screen.getByTestId('pack-llama'));
    expect(screen.getByTestId('category-llama-run')).toBeInTheDocument();
    expect(screen.queryByTestId('category-install')).not.toBeInTheDocument();
    expect(screen.getByTestId('chip-llama')).toBeInTheDocument();
    expect(screen.queryByTestId('chip-npm')).not.toBeInTheDocument();
    expect(screen.getByText('Listed order')).toBeInTheDocument();

    first.unmount();
    render(<App />);
    expect(screen.getByTestId('pack-llama')).toHaveAttribute('aria-checked', 'true');
  });

  it('searches all packs only with the toggle on', async () => {
    render(<App />);
    const input = screen.getByRole('searchbox', { name: /search tasks/i });

    fireEvent.change(input, { target: { value: 'quantize' } });
    await waitFor(() => expect(screen.getByText('No matching commands')).toBeInTheDocument());

    fireEvent.click(screen.getByTestId('search-all-packs'));
    expect(await screen.findByText('Quantize a GGUF model')).toBeInTheDocument();
    expect(screen.getByTestId('search-all-packs')).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByTestId('pack-js')).toHaveAttribute('aria-checked', 'true');
  });
});

describe('favorites and custom commands', () => {
  it('lists starred entries in the panel and removes them again', () => {
    render(<App />);
    const panel = document.getElementById('favorites-panel');
    if (!panel) throw new Error('Favorites panel is missing');

    expect(within(panel).getByText(/Star a command to keep it close at hand/)).toBeInTheDocument();

    fireEvent.click(screen.getByTestId(`star-task-${firstTask.id}`));
    expect(within(panel).getByText(firstTask.title)).toBeInTheDocument();
    expect(screen.getByTestId('favorites-pill')).toHaveTextContent('1');

    fireEvent.click(screen.getByTestId(`fav-remove-task:${firstTask.id}`));
    expect(within(panel).getByText(/Star a command to keep it close at hand/)).toBeInTheDocument();
  });

  it('lists starred commands with working copy and unstar buttons', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    const variant = firstTask.variants[0];
    if (!variant) throw new Error('Missing command fixture');
    const key = `cmd:${firstTask.id}:${variant.manager}`;

    render(<App />);
    fireEvent.click(screen.getByTestId(`star-cmd-${firstTask.id}-${variant.manager}`));
    const panel = document.getElementById('favorites-panel');
    if (!panel) throw new Error('Favorites panel is missing');

    expect(within(panel).getByText(variant.command)).toBeInTheDocument();
    fireEvent.click(within(panel).getByTestId(`fav-copy-command-${key}`));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(variant.command));

    fireEvent.click(within(panel).getByTestId(`fav-remove-${key}`));
    expect(within(panel).getByText(/Star a command to keep it close at hand/)).toBeInTheDocument();
  });

  it('shows only starred entries in the Favorites view', () => {
    const variant = firstTask.variants[0];
    if (!variant) throw new Error('Missing command fixture');

    render(<App />);
    fireEvent.click(screen.getByTestId(`star-cmd-${firstTask.id}-${variant.manager}`));
    fireEvent.click(screen.getByTestId('rail-favorites'));

    expect(screen.getAllByTestId('task-card')).toHaveLength(1);
    const commands = [...(screen.getByTestId('task-card').querySelectorAll('code') ?? [])].map(
      (code) => code.textContent,
    );
    expect(commands).toEqual([variant.command]);
  });

  it('expands Add command from the empty My commands view and announces saves', async () => {
    render(<App />);
    fireEvent.click(screen.getByTestId('rail-mine'));

    const main = screen.getByRole('main');
    fireEvent.click(within(main).getByRole('button', { name: 'Add command' }));

    const title = screen.getByLabelText('Title');
    expect(title).toHaveFocus();

    fireEvent.click(screen.getByTestId('add-save'));
    expect(screen.getByText('Title is required.')).toBeInTheDocument();
    expect(screen.getByText('Command is required.')).toBeInTheDocument();

    fireEvent.change(title, { target: { value: 'My local command' } });
    fireEvent.change(screen.getByLabelText('Command'), { target: { value: command } });
    fireEvent.click(screen.getByTestId('add-save'));

    expect(await screen.findByRole('status')).toHaveTextContent('Command added');
    expect(screen.getByRole('heading', { name: 'My local command' })).toBeInTheDocument();
  });

  it('reopens the drawer for Add command after either close path', () => {
    mockNarrowViewport();
    render(<App />);
    const toggle = screen.getByTestId('panel-toggle');

    fireEvent.click(toggle);
    expect(screen.getByRole('dialog', { name: 'Favorites panel' })).toBeInTheDocument();

    fireEvent.click(toggle);
    expect(screen.queryByRole('dialog', { name: 'Favorites panel' })).not.toBeInTheDocument();

    fireEvent.click(toggle);
    fireEvent.click(screen.getByTestId('drawer-close'));
    expect(screen.queryByRole('dialog', { name: 'Favorites panel' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('rail-mine'));
    fireEvent.click(within(screen.getByRole('main')).getByRole('button', { name: 'Add command' }));

    const dialog = screen.getByRole('dialog', { name: 'Favorites panel' });
    expect(within(dialog).getByLabelText('Title')).toHaveFocus();
  });

  it('creates, edits and deletes a user command', () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);

    render(<App />);
    fireEvent.click(screen.getByTestId('add-open'));

    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'My local command' } });
    fireEvent.change(screen.getByLabelText('Command'), { target: { value: command } });
    fireEvent.click(screen.getByRole('button', { name: /Save command/ }));

    fireEvent.click(screen.getByTestId('rail-mine'));
    expect(screen.getByRole('heading', { name: 'My local command' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Edit My local command' }));
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Renamed local command' } });
    fireEvent.click(screen.getByRole('button', { name: 'Update' }));
    expect(screen.getByRole('heading', { name: 'Renamed local command' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Delete Renamed local command' }));
    expect(confirm).toHaveBeenCalled();
    expect(screen.queryByRole('heading', { name: 'Renamed local command' })).not.toBeInTheDocument();
  });

  it('shows an error for a bad backup and asks before replacing data', async () => {
    const snippet = createSnippet({ title: 'Imported command', command, tags: [] });
    const backup = createBackup(DEFAULT_PREFERENCES, [], [snippet]);

    render(<App />);
    const input = screen.getByLabelText('Backup JSON file');

    fireEvent.change(input, {
      target: { files: [new File(['{bad'], 'bad.json', { type: 'application/json' })] },
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(/not valid JSON/);

    fireEvent.change(input, {
      target: {
        files: [new File([serializeBackup(backup)], 'backup.json', { type: 'application/json' })],
      },
    });
    const dialog = await screen.findByRole('alertdialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Replace all' }));

    fireEvent.click(screen.getByTestId('rail-mine'));
    expect(screen.getByRole('heading', { name: 'Imported command' })).toBeInTheDocument();
  });
});

describe('copy behavior', () => {
  it('copies exactly the command from a card', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    const variant = firstTask.variants[0];
    const managerName =
      managers.find((manager) => manager.id === variant.manager)?.name ?? variant.manager;

    render(<App />);
    fireEvent.click(
      screen.getAllByRole('button', { name: `Copy ${managerName} command` })[0],
    );

    await waitFor(() => expect(writeText).toHaveBeenCalledWith(variant.command));
    expect(await screen.findAllByText('Copied')).not.toHaveLength(0);
  });
});
