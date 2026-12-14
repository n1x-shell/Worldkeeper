/**
 * Two fingers on a drawing draw it larger or smaller (1.1.35, release plan step 2): pointer events, which Safari (13 and
 * later) and Chromium both send for fingers. Listened for on the box the drawing is in, before anything in it hears
 * them: when a second finger goes down, whatever the first had begun (a line, a room, a city picked up) is called off
 * as the browser would call it off, and nothing in the drawing hears either finger again until it is lifted.
 *
 * The browser must not zoom the whole page instead: the drawing's own surface has `touch-action: none`, and a box
 * that one finger still scrolls has `pan-x pan-y`; two fingers moving are also kept from the browser here.
 */
import { useEffect, useRef } from 'react';
import { PinchTracker, type Spot } from './pinch';

export type PinchHandlers = {
  /** A pinch begun, with the spot between the fingers. */
  start: (mid: Spot) => void;
  /** The fingers moved: how many times as far apart as at the start, and the spot between them now. */
  move: (scale: number, mid: Spot) => void;
};

export function usePinch(el: HTMLElement | null, on: PinchHandlers) {
  const live = useRef(on);
  live.current = on;
  useEffect(() => {
    if (!el) return;
    const fingers = new PinchTracker();
    // What each finger first touched, to call its work off there.
    const touched = new Map<number, EventTarget>();
    let quiet = false;
    const touch = (e: PointerEvent) => e.pointerType === 'touch';
    const down = (e: PointerEvent) => {
      if (!touch(e)) return;
      if (e.target) touched.set(e.pointerId, e.target);
      const change = fingers.down(e.pointerId, e.clientX, e.clientY);
      if (!fingers.holds(e.pointerId)) return;
      e.stopPropagation();
      e.preventDefault();
      if (change?.kind !== 'start') return;
      // The first finger's work is called off, as it is when the browser takes a touch for itself.
      quiet = true;
      try {
        for (const id of fingers.others(e.pointerId)) touched.get(id)?.dispatchEvent(new PointerEvent('pointercancel', { pointerId: id, pointerType: 'touch', bubbles: true }));
      } finally {
        quiet = false;
      }
      live.current.start(change.mid);
    };
    const move = (e: PointerEvent) => {
      if (!touch(e) || !fingers.holds(e.pointerId)) return;
      e.stopPropagation();
      const change = fingers.move(e.pointerId, e.clientX, e.clientY);
      if (change?.kind === 'move') live.current.move(change.scale, change.mid);
    };
    const up = (e: PointerEvent) => {
      if (quiet || !touch(e)) return;
      touched.delete(e.pointerId);
      const held = fingers.holds(e.pointerId);
      fingers.up(e.pointerId);
      if (held) e.stopPropagation();
    };
    // Two fingers moving are the drawing's, not the page's to zoom or scroll (and Safari's own pinch is kept off).
    const twoFingers = (e: TouchEvent) => {
      if (e.touches.length > 1 && e.cancelable) e.preventDefault();
    };
    const gesture = (e: Event) => e.preventDefault();
    const opts = { capture: true };
    el.addEventListener('pointerdown', down, opts);
    el.addEventListener('pointermove', move, opts);
    el.addEventListener('pointerup', up, opts);
    el.addEventListener('pointercancel', up, opts);
    el.addEventListener('touchmove', twoFingers, { passive: false });
    el.addEventListener('gesturestart', gesture);
    return () => {
      el.removeEventListener('pointerdown', down, opts);
      el.removeEventListener('pointermove', move, opts);
      el.removeEventListener('pointerup', up, opts);
      el.removeEventListener('pointercancel', up, opts);
      el.removeEventListener('touchmove', twoFingers);
      el.removeEventListener('gesturestart', gesture);
    };
  }, [el]);
}

/**
 * Keeps a pointer's moves coming to an element while it is down, outside it too. A browser throws instead when it does
 * not count the pointer as down (one it has already called off, or one that was only imitated): then the element
 * simply hears the moves that are over it, and nothing else goes wrong.
 */
export function capturePointer(el: Element, pointerId: number) {
  try {
    el.setPointerCapture(pointerId);
  } catch {
    /* the pointer is no longer down: nothing to keep */
  }
}
