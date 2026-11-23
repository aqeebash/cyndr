import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AppLogo } from './AppLogo';

describe('AppLogo', () => {
  it('renders the bundled icon.png asset with no accessible text of its own', () => {
    const { container } = render(<AppLogo />);
    const image = container.querySelector('img');

    expect(image).not.toBeNull();
    expect(image?.getAttribute('src')).toMatch(/icon.*\.png/);
    expect(image?.getAttribute('alt')).toBe('');
    expect(image?.getAttribute('aria-hidden')).toBe('true');
  });
});
