/**
 * How large a battle map is shown (1.1.31, planhand-13): fitted to the window, or at a size of its own, from a quarter
 * of its full size to three times it. Pure, so that the steps can be tested; the page keeps the size it is shown at.
 *
 * A size is how many times its full size the drawing is shown (1 is full size); `null` is fitted to the window.
 */

/** The sizes the buttons step through. */
export const ZOOM_STEPS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3];
/** The largest size, and the most pixels the drawing is ever shown across, whichever comes first. */
const MOST = 3;
const MOST_PIXELS = 16000;

/** The largest size a drawing so many pixels across and down can be shown at. */
export function largestZoom(width: number, height: number): number {
  return Math.min(MOST, MOST_PIXELS / Math.max(1, width, height));
}

/**
 * The next size up (`by` 1) or down (`by` -1) from the one shown, with the fitted size as one of the stops: `fitted` is
 * the size the drawing has when it is fitted to the window. Gives the size shown if there is none further that way.
 */
export function stepZoom(zoom: number | null, fitted: number, by: 1 | -1, most = MOST): number | null {
  const now = zoom ?? fitted;
  const stops: (number | null)[] = [...ZOOM_STEPS.filter((s) => s <= most + 1e-9), null];
  const size = (s: number | null) => s ?? fitted;
  const further = stops.filter((s) => (by > 0 ? size(s) > now + 0.01 : size(s) < now - 0.01));
  if (!further.length) return zoom;
  return further.reduce((best, s) => (Math.abs(size(s) - now) < Math.abs(size(best) - now) ? s : best));
}

/** Whether there is a size further up (`by` 1) or down (`by` -1) than the one shown. */
export function canZoom(zoom: number | null, fitted: number, by: 1 | -1, most = MOST): boolean {
  return stepZoom(zoom, fitted, by, most) !== zoom;
}

/** The size after a turn of the wheel with Ctrl held (or a pinch), smoothly: `delta` is the wheel's deltaY. */
export function wheelZoom(zoom: number | null, fitted: number, delta: number, most = MOST): number {
  const now = zoom ?? fitted;
  const least = Math.min(ZOOM_STEPS[0], fitted);
  return Math.min(most, Math.max(least, now * Math.exp(-delta * 0.002)));
}

/** What a size reads as: a percentage of the full size. */
export function zoomWord(zoom: number): string {
  return `${Math.round(zoom * 100)}%`;
}
