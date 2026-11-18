import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Popover, PopoverProvider } from './Popover';

function Example() {
  return (
    <PopoverProvider>
      <Popover id="one" label="One" ariaLabel="One" testId="popover-one">
        <p>First popover content</p>
      </Popover>
      <Popover id="two" label="Two" ariaLabel="Two" testId="popover-two">
        <p>Second popover content</p>
      </Popover>
    </PopoverProvider>
  );
}

describe('Popover', () => {
  it('allows only one open popover and closes on Escape with focus restored', async () => {
    render(<Example />);
    const first = screen.getByTestId('popover-one');
    const second = screen.getByTestId('popover-two');

    fireEvent.click(first);
    expect(screen.getByText('First popover content')).toBeInTheDocument();
    expect(first).toHaveAttribute('aria-expanded', 'true');

    fireEvent.click(second);
    expect(screen.queryByText('First popover content')).not.toBeInTheDocument();
    expect(screen.getByText('Second popover content')).toBeInTheDocument();
    expect(first).toHaveAttribute('aria-expanded', 'false');

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(second).toHaveFocus());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes on outside click and restores focus to the trigger', async () => {
    render(<Example />);
    const first = screen.getByTestId('popover-one');

    fireEvent.click(first);
    fireEvent.pointerDown(document.body);

    await waitFor(() => expect(first).toHaveFocus());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
