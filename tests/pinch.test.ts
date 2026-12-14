/** Two fingers on a drawing (1.1.35): the sums of a pinch, and which fingers belong to it. */
import { describe, expect, it } from 'vitest';
import { PinchTracker, apart, keepUnder, midpoint, pinchZoom } from '../client/src/lib/pinch';
import { ZOOM_STEPS, largestZoom } from '../client/src/lib/planZoom';

describe('the sums of a pinch', () => {
  it('finds the spot between two fingers and how far apart they are', () => {
    expect(midpoint({ x: 100, y: 200 }, { x: 300, y: 100 })).toEqual({ x: 200, y: 150 });
    expect(apart({ x: 0, y: 0 }, { x: 30, y: 40 })).toBe(50);
  });

  it('draws it as many times larger as the fingers are farther apart, within the ends', () => {
    expect(pinchZoom(1, 100, 200, 1, 4)).toBe(2);
    expect(pinchZoom(2, 200, 100, 1, 4)).toBe(1);
    // No further than the ends, either way.
    expect(pinchZoom(3, 100, 400, 1, 4)).toBe(4);
    expect(pinchZoom(1.5, 100, 10, 1, 4)).toBe(1);
    // A battle map: from a quarter (or the fitted size, if smaller) to the largest it can be shown.
    expect(pinchZoom(0.4, 100, 10, Math.min(ZOOM_STEPS[0], 0.4), largestZoom(1000, 800))).toBe(0.25);
    expect(pinchZoom(0.1, 100, 50, Math.min(ZOOM_STEPS[0], 0.1), 3)).toBe(0.1);
    expect(pinchZoom(2, 100, 1000, 0.25, largestZoom(8000, 4000))).toBe(2);
    // To a hundredth, and fingers on one spot change nothing.
    expect(pinchZoom(1, 300, 400, 1, 4)).toBe(1.33);
    expect(pinchZoom(1.5, 0, 0, 1, 4)).toBe(1.5);
  });

  it('keeps the spot of the drawing that was between the fingers under them', () => {
    // The middle of a drawing 2000 across and 1000 down, with the fingers 300 and 200 into the box: scrolled 700, 300.
    expect(keepUnder({ fx: 0.5, fy: 0.5 }, 2000, 1000, 300, 200)).toEqual({ left: 700, top: 300 });
  });
});

describe('which fingers make a pinch', () => {
  it('starts with the second finger, and both belong to it until lifted', () => {
    const f = new PinchTracker();
    expect(f.down(1, 100, 100)).toBeNull();
    expect(f.holds(1)).toBe(false);
    expect(f.down(2, 300, 100)).toEqual({ kind: 'start', mid: { x: 200, y: 100 } });
    expect(f.holds(1) && f.holds(2)).toBe(true);
    expect(f.others(2)).toEqual([1]);
    expect(f.move(2, 500, 100)).toEqual({ kind: 'move', scale: 2, mid: { x: 300, y: 100 } });
    expect(f.up(1)).toEqual({ kind: 'end' });
    // The finger left down still belongs to the pinch: lifting it does nothing more, and the drawing never hears it.
    expect(f.holds(2)).toBe(true);
    expect(f.move(2, 520, 100)).toBeNull();
    expect(f.up(2)).toBeNull();
    expect(f.holds(2)).toBe(false);
  });

  it('leaves one finger to the drawing', () => {
    const f = new PinchTracker();
    f.down(7, 10, 10);
    expect(f.move(7, 50, 50)).toBeNull();
    expect(f.holds(7)).toBe(false);
    expect(f.up(7)).toBeNull();
  });

  it('holds a third finger without counting it', () => {
    const f = new PinchTracker();
    f.down(1, 0, 0);
    f.down(2, 100, 0);
    expect(f.down(3, 50, 50)).toBeNull();
    expect(f.holds(3)).toBe(true);
    expect(f.move(3, 80, 80)).toBeNull();
    expect(f.up(3)).toBeNull();
    expect(f.move(2, 200, 0)).toEqual({ kind: 'move', scale: 2, mid: { x: 100, y: 0 } });
  });
});
