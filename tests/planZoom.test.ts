/** How large a battle map is shown (1.1.31, planhand-13): the steps of the zoom, with Fit among them. */
import { describe, expect, it } from 'vitest';
import { ZOOM_STEPS, canZoom, largestZoom, stepZoom, wheelZoom, zoomWord } from '../client/src/lib/planZoom';

describe('the size a battle map is shown at', () => {
  it('steps by a quarter of its full size, from a quarter to three times, with the fitted size as a stop', () => {
    expect(ZOOM_STEPS[0]).toBe(0.25);
    expect(ZOOM_STEPS[ZOOM_STEPS.length - 1]).toBe(3);
    // Fitted at 40%: larger is 50%, smaller is 25%; from 50% smaller comes back to Fit.
    expect(stepZoom(null, 0.4, 1)).toBe(0.5);
    expect(stepZoom(null, 0.4, -1)).toBe(0.25);
    expect(stepZoom(0.5, 0.4, -1)).toBeNull();
    expect(stepZoom(0.25, 0.4, 1)).toBeNull();
    expect(stepZoom(1, 0.4, 1)).toBe(1.25);
  });

  it('goes no further than the ends, and says so', () => {
    expect(stepZoom(3, 0.4, 1)).toBe(3);
    expect(canZoom(3, 0.4, 1)).toBe(false);
    expect(canZoom(0.25, 0.4, -1)).toBe(false);
    // A drawing fitted smaller than a quarter can still be made smaller than a quarter only by fitting it.
    expect(stepZoom(0.25, 0.1, -1)).toBeNull();
    expect(canZoom(null, 0.1, -1)).toBe(false);
  });

  it('keeps a very large drawing to a size the browser can show', () => {
    expect(largestZoom(1000, 800)).toBe(3);
    expect(largestZoom(8000, 4000)).toBe(2);
    expect(stepZoom(2, 0.2, 1, largestZoom(8000, 4000))).toBe(2);
  });

  it('zooms smoothly with Ctrl and the wheel, within the same ends', () => {
    expect(wheelZoom(1, 0.4, -100)).toBeGreaterThan(1);
    expect(wheelZoom(1, 0.4, 100)).toBeLessThan(1);
    expect(wheelZoom(3, 0.4, -1000)).toBe(3);
    expect(wheelZoom(null, 0.1, 1000)).toBe(0.1);
    expect(zoomWord(1.5)).toBe('150%');
  });
});
