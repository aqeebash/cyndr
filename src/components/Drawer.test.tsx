import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { Drawer } from './Drawer';

function Example() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open drawer
      </button>
      <Drawer open={open} onClose={() => setOpen(false)} side="right" label="Test drawer">
        <p>Drawer content</p>
      </Drawer>
    </>
  );
}

describe('Drawer', () => {
  it('closes on Escape and restores focus to the opener', async () => {
    render(<Example />);
    const opener = screen.getByRole('button', { name: 'Open drawer' });
    opener.focus();

    fireEvent.click(opener);
    expect(screen.getByRole('dialog', { name: 'Test drawer' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId('drawer-close')).toHaveFocus());

    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(opener).toHaveFocus());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes on scrim and close button clicks', () => {
    render(<Example />);
    fireEvent.click(screen.getByRole('button', { name: 'Open drawer' }));
    fireEvent.click(screen.getByTestId('drawer-scrim'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Open drawer' }));
    fireEvent.click(screen.getByTestId('drawer-close'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
