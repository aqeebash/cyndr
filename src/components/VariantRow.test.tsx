import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { managers } from '../data';
import { VariantRow } from './VariantRow';

const manager = managers[0];
if (!manager) throw new Error('Missing manager fixture');

describe('VariantRow', () => {
  it('shows the full manager name, a horizontal speed meter and visible badges', () => {
    render(
      <VariantRow
        variant={{
          manager: manager.id,
          command: `${manager.id} install --frozen-lockfile`,
          note: 'A note that stays on its own line.',
          minVersion: '1.2',
          caveat: 'Only works in newer projects.',
          speedRank: 2,
        }}
        manager={manager}
        isFastest
        favoriteKey={`cmd:task-1:${manager.id}`}
        isFavorite={false}
        onToggleFavorite={() => undefined}
        copyTestId={`copy-task-1-${manager.id}`}
      />,
    );

    expect(screen.getByText(manager.name)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Typical speed: fast' })).toBeInTheDocument();
    expect(screen.getByText('Fastest')).toBeInTheDocument();
    expect(screen.getByText('Requires ≥ 1.2')).toBeInTheDocument();
    expect(screen.getByText('Only works in newer projects.')).toBeInTheDocument();
    expect(screen.getByTestId(`copy-task-1-${manager.id}`)).toBeInTheDocument();
    expect(screen.getByTestId(`star-cmd-task-1-${manager.id}`)).toBeInTheDocument();
  });
});
