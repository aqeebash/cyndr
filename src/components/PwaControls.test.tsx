import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PwaControls } from './PwaControls';

const originalServiceWorker = Object.getOwnPropertyDescriptor(navigator, 'serviceWorker');

describe('PwaControls', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    if (originalServiceWorker) {
      Object.defineProperty(navigator, 'serviceWorker', originalServiceWorker);
    } else {
      Reflect.deleteProperty(navigator, 'serviceWorker');
    }
  });

  it('shows the install button only after beforeinstallprompt fires', async () => {
    render(<PwaControls />);
    expect(screen.queryByRole('button', { name: 'Install app' })).not.toBeInTheDocument();

    const prompt = vi.fn(() => Promise.resolve());
    const event = new Event('beforeinstallprompt', { cancelable: true });
    Object.defineProperty(event, 'prompt', { value: prompt });
    Object.defineProperty(event, 'userChoice', {
      value: Promise.resolve({ outcome: 'accepted' }),
    });

    fireEvent(window, event);
    expect(screen.getByRole('button', { name: 'Install app' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Install app' }));

    expect(prompt).toHaveBeenCalled();
  });

  it('shows the update toast and asks the waiting worker to activate', async () => {
    const postMessage = vi.fn();
    const waiting = { postMessage } as unknown as ServiceWorker;
    const registration = {
      waiting,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as ServiceWorkerRegistration;
    const container = {
      getRegistration: vi.fn(() => Promise.resolve(registration)),
      controller: {},
      addEventListener: vi.fn(),
    } as unknown as ServiceWorkerContainer;

    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: container,
    });

    render(<PwaControls />);

    expect(await screen.findByText('New version available — Refresh')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Refresh to new version' }));

    expect(postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
  });
});
