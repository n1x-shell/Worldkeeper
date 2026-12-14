/**
 * Two fingers on a drawing (1.1.35): spread apart they draw it larger about the spot between them, pinched together
 * smaller, and moved together they move over it. One finger still does what it did. Pure, so that it can be tested
 * without a browser: `usePinch` (in `usePinch.ts`) feeds it the fingers as they go down, move and come up.
 */

/** A point of the window, in its own pixels. */
export type Spot = { x: number; y: number };

/** The spot halfway between two fingers. */
export const midpoint = (a: Spot, b: Spot): Spot => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/** How far apart two fingers are. */
export const apart = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * The size a drawing is shown at during a pinch: the size it had when the second finger went down (`start`), times how
 * far apart the fingers are now (`now`) over how far apart they were then (`from`), kept between `least` and `most`,
 * and to a hundredth.
 */
export function pinchZoom(start: number, from: number, now: number, least: number, most: number): number {
  const k = from > 0 && now > 0 ? start * (now / from) : start;
  return Math.round(Math.min(most, Math.max(least, k)) * 100) / 100;
}

/**
 * Where a box that scrolls is to be scrolled to so that a spot of what is in it stays under the fingers: `fx` and
 * `fy` are that spot as parts of the width and height of what is in it, `width` and `height` what is in it now, and
 * `px` and `py` where the fingers' midpoint is in the box.
 */
export function keepUnder(f: { fx: number; fy: number }, width: number, height: number, px: number, py: number): { left: number; top: number } {
  return { left: f.fx * width - px, top: f.fy * height - py };
}

/** What happened to the fingers on a drawing. */
export type PinchChange = { kind: 'start'; mid: Spot } | { kind: 'move'; scale: number; mid: Spot } | { kind: 'end' } | null;

/**
 * The fingers on a drawing, by the pointer's number. The second finger down starts a pinch; from then on every finger
 * that was down belongs to the pinch (`holds`), until it comes up, so that the drawing does nothing with it.
 */
export class PinchTracker {
  private fingers = new Map<number, Spot>();
  private held = new Set<number>();
  private from = 0;
  private pinching = false;

  /** A finger down. */
  down(id: number, x: number, y: number): PinchChange {
    // A third finger during a pinch is held, and otherwise not counted: the pinch is the first two.
    if (this.pinching) {
      this.held.add(id);
      return null;
    }
    this.fingers.set(id, { x, y });
    if (this.fingers.size !== 2) return null;
    const [a, b] = [...this.fingers.values()];
    this.pinching = true;
    this.from = apart(a, b);
    for (const f of this.fingers.keys()) this.held.add(f);
    return { kind: 'start', mid: midpoint(a, b) };
  }

  /** A finger moved. */
  move(id: number, x: number, y: number): PinchChange {
    if (!this.fingers.has(id)) return null;
    this.fingers.set(id, { x, y });
    if (!this.pinching) return null;
    const [a, b] = [...this.fingers.values()];
    if (!b) return null;
    return { kind: 'move', scale: this.from > 0 ? apart(a, b) / this.from : 1, mid: midpoint(a, b) };
  }

  /** A finger up, or taken by the browser. */
  up(id: number): PinchChange {
    this.fingers.delete(id);
    this.held.delete(id);
    if (!this.pinching || this.fingers.size >= 2) return null;
    this.pinching = false;
    return { kind: 'end' };
  }

  /** Whether this finger is part of a pinch, so the drawing should take no notice of it. */
  holds(id: number): boolean {
    return this.held.has(id);
  }

  /** The fingers down now, but for `id`. */
  others(id: number): number[] {
    return [...this.fingers.keys()].filter((f) => f !== id);
  }
}
