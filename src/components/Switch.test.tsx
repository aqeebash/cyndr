import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { Switch } from './Switch';

function Harness() {
  const [checked, setChecked] = useState(false);
  return <Switch checked={checked} onChange={setChecked} label="Search all packs" testId="search-all-packs" />;
}

describe('Switch', () => {
  it('renders a capsule track with an 18px knob', () => {
    render(<Harness />);
    const control = screen.getByRole('switch', { name: 'Search all packs' });

    expect(control).toHaveClass('h-[22px]', 'w-10', 'shrink-0', 'rounded-full', 'p-[2px]');
    expect(control.querySelector('span')).toHaveClass('h-[18px]', 'w-[18px]', 'rounded-full', 'translate-x-0');
  });

  it('flips aria-checked on click', () => {
    render(<Harness />);
    const control = screen.getByTestId('search-all-packs');

    expect(control).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(control);
    expect(control).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(control);
    expect(control).toHaveAttribute('aria-checked', 'false');
  });

  it('flips aria-checked on Space and Enter', () => {
    render(<Harness />);
    const control = screen.getByTestId('search-all-packs');

    fireEvent.keyDown(control, { key: ' ' });
    expect(control).toHaveAttribute('aria-checked', 'true');
    fireEvent.keyDown(control, { key: 'Enter' });
    expect(control).toHaveAttribute('aria-checked', 'false');
  });

  it('toggles when the label text is clicked', () => {
    render(<Harness />);
    const control = screen.getByTestId('search-all-packs');

    fireEvent.click(screen.getByText('Search all packs'));
    expect(control).toHaveAttribute('aria-checked', 'true');
  });
});
