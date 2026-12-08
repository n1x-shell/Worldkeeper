/** A screen whose file could not be fetched says so in plain words and offers to reload the window (docs/ux-review trouble-5). */
import { describe, expect, it } from 'vitest';
import { isScreenFileLoadError } from '../client/src/components/ui/loadError';

describe('a screen that could not be loaded', () => {
  it.each([
    'Failed to fetch dynamically imported module: http://127.0.0.1:4421/assets/Live-CweEV6jg.js',
    'error loading dynamically imported module: http://127.0.0.1:4421/assets/Live-CweEV6jg.js',
    'Importing a module script failed.',
  ])('is told apart in each browser: %s', (message) => {
    expect(isScreenFileLoadError(message)).toBe(true);
  });
  it('is not confused with a screen that broke on its own', () => {
    expect(isScreenFileLoadError("Cannot read properties of undefined (reading 'name')")).toBe(false);
  });
});
