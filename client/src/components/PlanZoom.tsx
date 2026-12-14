/**
 * How large the battle map is shown (1.1.31, planhand-13): Fit, full size, larger and smaller, and Ctrl and the wheel
 * (or a pinch on a touchpad) over the drawing. The drawing keeps the spot under the pointer, or the middle of what is in
 * view, where it was. Two fingers on a touch screen (1.1.35) draw it larger or smaller about the spot between them; one
 * finger still scrolls it, or changes it in the hand editor.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react';
import { ZOOM_STEPS, canZoom, largestZoom, stepZoom, wheelZoom, zoomWord } from '../lib/planZoom';
import { keepUnder, pinchZoom } from '../lib/pinch';
import { usePinch } from '../lib/usePinch';

/** Where in the drawing a spot of the window is, to keep it there as the size changes. */
type Anchor = { fx: number; fy: number; px: number; py: number };

/**
 * The size the battle map is shown at, for a drawing so many pixels across and down at full size. `scroller` goes on
 * the box the drawing scrolls in, `picture` on the drawing; `style` is the drawing's size, or undefined when it is fitted.
 */
export function usePlanZoom(width: number, height: number, hold = false) {
  const [zoom, setZoomState] = useState<number | null>(null);
  const [scroller, setScroller] = useState<HTMLElement | null>(null);
  const box = useRef<HTMLElement | null>(null);
  const toScroller = useCallback((el: HTMLElement | null) => {
    box.current = el;
    // One finger still scrolls the box (the hand editor's own surface keeps it for drawing), and the page is not zoomed.
    if (el) el.style.touchAction = 'pan-x pan-y';
    setScroller(el);
  }, []);
  const picture = useRef<HTMLImageElement | null>(null);
  // The size the drawing has when it is fitted: measured while it is, and remembered while it is not.
  const [fitted, setFitted] = useState(1);
  const anchor = useRef<Anchor | null>(null);
  const most = largestZoom(width, height);
  const live = useRef({ zoom, most, fitted });
  live.current = { zoom, most, fitted };
  // `hold`: while the GM works on it, a sheet that grows is not shrunk to fit: it keeps the size it had (planhand-11).
  const sheet = useRef(`${width}x${height}`);
  useLayoutEffect(() => {
    const was = sheet.current;
    sheet.current = `${width}x${height}`;
    if (hold && was !== sheet.current && live.current.zoom == null) setZoomState(live.current.fitted);
  }, [width, height, hold]);

  const measure = useCallback(() => {
    const img = picture.current;
    if (live.current.zoom != null || !img?.clientWidth || !width) return;
    const now = img.clientWidth / width;
    if (Math.abs(now - live.current.fitted) > 0.002) setFitted(now);
  }, [width]);
  useLayoutEffect(() => {
    measure();
    const img = picture.current;
    if (!img || typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(measure);
    watch.observe(img);
    return () => watch.disconnect();
  }, [measure, zoom]);

  /** A size chosen, keeping the spot at a point of the window (the middle of the box if none is given) where it is. */
  const setZoom = useCallback(
    (next: number | null, at?: { clientX: number; clientY: number }) => {
      if (scroller) {
        const r = scroller.getBoundingClientRect();
        const [px, py] = at ? [at.clientX - r.left, at.clientY - r.top] : [scroller.clientWidth / 2, scroller.clientHeight / 2];
        anchor.current = { fx: (scroller.scrollLeft + px) / Math.max(1, scroller.scrollWidth), fy: (scroller.scrollTop + py) / Math.max(1, scroller.scrollHeight), px, py };
      }
      setZoomState(next);
    },
    [scroller],
  );
  useLayoutEffect(() => {
    const a = anchor.current;
    const el = box.current;
    anchor.current = null;
    if (!a || !el) return;
    const to = keepUnder(a, el.scrollWidth, el.scrollHeight, a.px, a.py);
    [el.scrollLeft, el.scrollTop] = [to.left, to.top];
  }, [zoom]);

  // Two fingers: the size when they went down and the spot of the drawing between them, which stays between them.
  const pinched = useRef<{ k: number; fx: number; fy: number } | null>(null);
  const inBox = (el: HTMLElement, mid: { x: number; y: number }) => {
    const r = el.getBoundingClientRect();
    return [mid.x - r.left, mid.y - r.top];
  };
  usePinch(scroller, {
    start: (mid) => {
      const el = box.current;
      if (!el) return;
      const [px, py] = inBox(el, mid);
      pinched.current = { k: live.current.zoom ?? live.current.fitted, fx: (el.scrollLeft + px) / Math.max(1, el.scrollWidth), fy: (el.scrollTop + py) / Math.max(1, el.scrollHeight) };
    },
    move: (scale, mid) => {
      const [el, p] = [box.current, pinched.current];
      if (!el || !p) return;
      const { zoom: now, most: top, fitted: fit } = live.current;
      const next = pinchZoom(p.k, 1, scale, Math.min(ZOOM_STEPS[0], fit), top);
      const [px, py] = inBox(el, mid);
      if (next === now) {
        const to = keepUnder(p, el.scrollWidth, el.scrollHeight, px, py);
        [el.scrollLeft, el.scrollTop] = [to.left, to.top];
        return;
      }
      anchor.current = { fx: p.fx, fy: p.fy, px, py };
      live.current = { ...live.current, zoom: next };
      setZoomState(next);
    },
  });

  // Ctrl and the wheel over the drawing, or a pinch on a touchpad (which the browser sends as the same).
  useEffect(() => {
    if (!scroller) return;
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const { zoom: now, most: top, fitted: fit } = live.current;
      setZoom(wheelZoom(now, fit, e.deltaY * (e.deltaMode === 1 ? 16 : 1), top), e);
    };
    scroller.addEventListener('wheel', wheel, { passive: false });
    return () => scroller.removeEventListener('wheel', wheel);
  }, [scroller, setZoom]);

  const style: CSSProperties | undefined = zoom == null ? undefined : { width: Math.round(width * zoom), maxWidth: 'none', maxHeight: 'none', height: 'auto' };
  const step = (by: 1 | -1) => setZoom(stepZoom(zoom, fitted, by, most));
  const controls = (
    <span className="inline-flex items-center gap-0.5" role="group" aria-label="How large the battle map is shown" data-testid="plan-zoom">
      <button
        type="button"
        className="btn-ghost"
        disabled={!canZoom(zoom, fitted, -1, most)}
        onClick={() => step(-1)}
        aria-label="Show it smaller"
        title="Show it smaller (Ctrl and the wheel over the battle map)"
        data-testid="plan-zoom-out"
      >
        <ZoomOut size={14} />
      </button>
      <span className="w-10 text-center text-xs tabular-nums text-dim" aria-live="polite" data-testid="plan-zoom-size">
        {zoomWord(zoom ?? fitted)}
      </span>
      <button
        type="button"
        className="btn-ghost"
        disabled={!canZoom(zoom, fitted, 1, most)}
        onClick={() => step(1)}
        aria-label="Show it larger"
        title="Show it larger (Ctrl and the wheel over the battle map)"
        data-testid="plan-zoom-in"
      >
        <ZoomIn size={14} />
      </button>
      <button type="button" className="btn-ghost" aria-pressed={zoom == null} onClick={() => setZoom(null)} title="Fit it on the screen" data-testid="plan-zoom-fit">
        Fit
      </button>
      <button type="button" className="btn-ghost" aria-pressed={zoom === 1} onClick={() => setZoom(1)} title="Full size" data-testid="plan-zoom-full">
        100%
      </button>
    </span>
  );
  return { zoom, style, scroller: toScroller, picture, onLoad: measure, controls };
}
