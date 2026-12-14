/**
 * What lies over a world map's sheet while it is worked on by hand (1.1.2; picking, 1.1.4). With the Select tool every
 * city, landmark and piece of lettering can be picked with a click and moved by dragging or with the arrow keys; they
 * show only under the pointer, when they have the keyboard, or when picked, so the sheet is seen as it is. With the
 * Paint tool a brush is drawn over the sheet; with Add, a click puts something down; with Remove, a click takes
 * something away. What is done here is told to whatever holds the map, which makes it again.
 */
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import {
  BRUSH_SIZES,
  LANDMARK_LABELS,
  LINE_LABELS,
  SHEET,
  brushed,
  landmarkRoom,
  landmarkScale,
  townFigure,
  type WorldLine,
  type Brush,
  type Label,
  type Pt,
  type Stroke,
  type WorldMap,
} from '@shared/world/index';
import { capturePointer } from '../lib/usePinch';

/** What the pointer does on the sheet. `look` (1.1.11) only moves the sheet about in its frame: nothing is picked or changed. */
export type HandTool = 'select' | 'paint' | 'add' | 'remove' | 'draw' | 'look';
export type BrushSize = keyof typeof BRUSH_SIZES;
/** A thing on the map that can be picked: a city, a landmark, or a piece of lettering. */
export type Picked = { what: 'town'; i: number } | { what: 'landmark'; i: number } | { what: 'line'; i: number } | { what: 'label'; kind: Label['kind']; slot: number };
export const samePick = (a: Picked | null, b: Picked | null) =>
  !!a && !!b && a.what === b.what && (a.what === 'label' ? a.kind === (b as typeof a).kind && a.slot === (b as typeof a).slot : a.i === (b as typeof a).i);

type Held = Picked & { x: number; y: number };
const INK = '#7a1414';

export function WorldHandOverlay(props: {
  map: WorldMap;
  tool: HandTool;
  brush: Brush;
  size: BrushSize;
  realm: number;
  picked: Picked | null;
  onPick: (item: Picked | null) => void;
  onMove: (item: Picked, x: number, y: number) => void;
  onPaint: (strokes: Stroke[]) => void;
  onAdd: (x: number, y: number) => void;
  onRemove: (item: Picked) => void;
  /** The lines drawn on the map by hand (1.1.8), as they were laid: through their own points, not as they are smoothed. */
  lines: WorldLine[];
  /** The line being drawn: its points so far. A click on the sheet gives the next, and a double click ends it. */
  pen: Pt[];
  onPen: (p: Pt) => void;
  onPenDone: () => void;
  /** One point of a line put somewhere else; or, given nowhere, taken out of the line. */
  onPoint: (line: number, point: number, at: Pt | null) => void;
  /**
   * The sheet drawn larger than its frame (1.1.11): with Select, a drag over empty paper moves the sheet under the
   * pointer, and with the hand (`look`) a drag anywhere does. Told how far the pointer has gone, in the screen's own
   * units. Not given when the whole sheet is in view.
   */
  onPan?: (dx: number, dy: number) => void;
}) {
  const { map, tool, picked } = props;
  const sheet = useRef<SVGSVGElement>(null);
  const [held, setHeld] = useState<Held | null>(null);
  const grip = useRef<Pt>([0, 0]);
  const [path, setPath] = useState<Pt[] | null>(null);
  const [over, setOver] = useState<Pt | null>(null);
  // One point of the picked line, while it is dragged.
  const [knot, setKnot] = useState<{ line: number; point: number; at: Pt } | null>(null);
  // Where the pointer went down on empty paper with Select, and whether it has since been dragged.
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  // A finger's tap with Add or the pen counts when it is lifted, not when it touches: a second finger may yet follow it
  // to pinch the sheet larger (1.1.35), and then nothing is put down.
  const tap = useRef<Pt | null>(null);
  const at = (e: { clientX: number; clientY: number }): Pt => {
    const box = sheet.current!.getBoundingClientRect();
    return [((e.clientX - box.left) / box.width) * SHEET.w, ((e.clientY - box.top) / box.height) * SHEET.h];
  };
  const r = BRUSH_SIZES[props.size];
  const done = (was: Held) => {
    if (!held || !samePick(held, was)) return;
    if (held.x !== was.x || held.y !== was.y) props.onMove(was, held.x, held.y);
    setHeld(null);
  };
  /** What a thing answers to: a click picks it (or takes it away, with that tool); a drag or the arrow keys move it. */
  const handle = (was: Held, name: string) => {
    const on = samePick(picked, was) || samePick(held, was);
    const common = {
      tabIndex: 0,
      role: 'button',
      className: `outline-none transition-opacity ${on ? 'opacity-100' : 'opacity-0 hover:opacity-100 focus-visible:opacity-100'}`,
      fill: INK,
      fillOpacity: on ? 0.16 : 0.08,
      stroke: INK,
      strokeWidth: on ? 4 : 3,
      strokeDasharray: was.what === 'label' ? '12 8' : undefined,
    };
    if (tool === 'remove')
      return {
        ...common,
        'aria-label': `Take ${name} away`,
        style: { cursor: 'pointer' },
        onClick: () => props.onRemove(was),
        onKeyDown: (e: KeyboardEvent<SVGElement>) => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          props.onRemove(was);
        },
      };
    return {
      ...common,
      'aria-label': `${name}. Enter picks it; the arrow keys move it.`,
      'aria-pressed': samePick(picked, was),
      style: { cursor: samePick(held, was) ? 'grabbing' : 'grab' },
      onPointerDown: (e: PointerEvent<SVGElement>) => {
        e.stopPropagation();
        capturePointer(e.currentTarget, e.pointerId);
        const [x, y] = at(e);
        grip.current = [was.x - x, was.y - y];
        setHeld(was);
        props.onPick(was);
      },
      onPointerMove: (e: PointerEvent<SVGElement>) => {
        if (!samePick(held, was) || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
        const [x, y] = at(e);
        setHeld({ ...was, x: Math.round(x + grip.current[0]), y: Math.round(y + grip.current[1]) });
      },
      onPointerUp: () => done(was),
      onPointerCancel: () => setHeld(null),
      onKeyDown: (e: KeyboardEvent<SVGElement>) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          props.onPick(was);
          return;
        }
        const way: Record<string, Pt> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
        const d = way[e.key];
        if (!d) return;
        e.preventDefault();
        const from = held && samePick(held, was) ? held : was;
        const far = e.shiftKey ? 40 : 8;
        setHeld({ ...was, x: Math.max(20, Math.min(SHEET.w - 20, from.x + d[0] * far)), y: Math.max(20, Math.min(SHEET.h - 20, from.y + d[1] * far)) });
      },
      onKeyUp: (e: KeyboardEvent<SVGElement>) => e.key.startsWith('Arrow') && done(was),
      onBlur: () => done(was),
    };
  };
  const where = (was: Held): Held => (held && samePick(held, was) ? { ...was, x: held.x, y: held.y } : was);
  const things = tool === 'select' || tool === 'remove';

  return (
    <svg
      ref={sheet}
      viewBox={`0 0 ${SHEET.w} ${SHEET.h}`}
      className="absolute inset-0 h-full w-full touch-none select-none"
      style={{ cursor: tool === 'paint' || tool === 'add' || tool === 'draw' ? 'crosshair' : (tool === 'select' || tool === 'look') && props.onPan ? 'grab' : undefined }}
      data-testid="world-hand"
      onPointerDown={(e) => {
        if ((tool === 'add' || tool === 'draw') && e.pointerType === 'touch') tap.current = at(e);
        else if (tool === 'add') props.onAdd(...at(e));
        else if (tool === 'draw') props.onPen(at(e));
        if (tool === 'select' || tool === 'look') {
          // A click on empty paper picks nothing; a drag moves the sheet, if there is more of it than is in view.
          capturePointer(e.currentTarget, e.pointerId);
          drag.current = { x: e.clientX, y: e.clientY, moved: false };
        }
        if (tool !== 'paint') return;
        capturePointer(e.currentTarget, e.pointerId);
        setPath([at(e)]);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (d && (tool === 'select' || tool === 'look')) {
          const [dx, dy] = [e.clientX - d.x, e.clientY - d.y];
          if (!props.onPan || (!d.moved && Math.hypot(dx, dy) < 5)) return;
          drag.current = { x: e.clientX, y: e.clientY, moved: true };
          return props.onPan(dx, dy);
        }
        if (tool === 'draw') setOver(at(e));
        if (tool !== 'paint') return;
        const p = at(e);
        setOver(p);
        if (path) setPath([...path, p]);
      }}
      onPointerLeave={() => setOver(null)}
      onPointerUp={() => {
        const tapped = tap.current;
        tap.current = null;
        if (tapped && tool === 'add') props.onAdd(...tapped);
        if (tapped && tool === 'draw') props.onPen(tapped);
        if (drag.current) {
          if (!drag.current.moved && tool === 'select') props.onPick(null);
          drag.current = null;
        }
        if (!path || tool !== 'paint') return;
        props.onPaint(brushed(path, r, props.brush, props.realm));
        setPath(null);
      }}
      onPointerCancel={() => {
        tap.current = null;
        drag.current = null;
        setPath(null);
      }}
      onDoubleClick={() => tool === 'draw' && props.onPenDone()}
    >
      {tool === 'draw' && (
        // The line as it stands, and on to where the pointer is.
        <g pointerEvents="none" data-testid="world-pen">
          {props.pen.length > 0 && (
            <polyline
              points={[...props.pen, ...(over ? [over] : [])].map((p) => p.join(',')).join(' ')}
              fill="none"
              stroke={INK}
              strokeWidth={4}
              strokeDasharray="14 8"
              strokeLinejoin="round"
              opacity={0.85}
            />
          )}
          {props.pen.map((p, n) => (
            <circle key={n} cx={p[0]} cy={p[1]} r={7} fill="#f3d9b5" stroke={INK} strokeWidth={3} />
          ))}
        </g>
      )}
      {things &&
        props.lines.map((l, i) => {
          const was: Held = { what: 'line', i, x: l.pts[0][0], y: l.pts[0][1] };
          const now = where(was);
          const on = samePick(picked, was);
          // While a point of it is dragged, the line runs through where the point is held.
          const pts = l.pts.map((p, n): Pt => (knot && knot.line === i && knot.point === n ? knot.at : [p[0] + now.x - was.x, p[1] + now.y - was.y]));
          const a = handle(was, `${LINE_LABELS[l.kind]} of ${l.pts.length} points`);
          return (
            <g key={`w${i}`}>
              <polyline
                {...a}
                points={pts.map((p) => p.join(',')).join(' ')}
                fill="none"
                fillOpacity={0}
                strokeOpacity={on ? 0.45 : 0.3}
                strokeWidth={on ? 12 : 20}
                strokeLinejoin="round"
                strokeLinecap="round"
                pointerEvents="stroke"
                data-testid={`world-line-${i}`}
              />
              {on &&
                tool === 'select' &&
                pts.map((p, n) => (
                  <circle
                    key={n}
                    cx={p[0]}
                    cy={p[1]}
                    r={10}
                    fill="#f3d9b5"
                    stroke={INK}
                    strokeWidth={3.5}
                    tabIndex={0}
                    role="button"
                    className="outline-none focus-visible:stroke-[6]"
                    style={{ cursor: 'move' }}
                    aria-label={`Point ${n + 1} of ${pts.length}. The arrow keys move it; Delete takes it out of the line.`}
                    data-testid={`world-line-${i}-point-${n}`}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      capturePointer(e.currentTarget, e.pointerId);
                      setKnot({ line: i, point: n, at: p });
                    }}
                    onPointerMove={(e) => knot && knot.line === i && knot.point === n && e.currentTarget.hasPointerCapture(e.pointerId) && setKnot({ ...knot, at: at(e) })}
                    onPointerUp={() => {
                      if (knot && knot.line === i && knot.point === n && (knot.at[0] !== l.pts[n][0] || knot.at[1] !== l.pts[n][1])) props.onPoint(i, n, knot.at);
                      setKnot(null);
                    }}
                    onPointerCancel={() => setKnot(null)}
                    onKeyDown={(e) => {
                      if ((e.key === 'Delete' || e.key === 'Backspace') && pts.length > 2) {
                        e.preventDefault();
                        return props.onPoint(i, n, null);
                      }
                      const way: Record<string, Pt> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
                      const d = way[e.key];
                      if (!d) return;
                      e.preventDefault();
                      const far = e.shiftKey ? 40 : 8;
                      props.onPoint(i, n, [l.pts[n][0] + d[0] * far, l.pts[n][1] + d[1] * far]);
                    }}
                  />
                ))}
            </g>
          );
        })}
      {tool === 'paint' && (
        <g pointerEvents="none">
          {path && brushed(path, r, props.brush).map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={r} fill={INK} opacity={0.18} />)}
          {over && <circle cx={over[0]} cy={over[1]} r={r} fill="none" stroke={INK} strokeWidth={3} strokeDasharray="10 8" />}
        </g>
      )}
      {things &&
        map.labels.map((l) => {
          const was: Held = { what: 'label', kind: l.kind, slot: l.slot, x: l.x, y: l.y };
          const now = where(was);
          if (tool === 'remove' && l.kind === 'realm') return null;
          return (
            <rect
              key={`${l.kind}${l.slot}`}
              x={now.x - l.w / 2}
              y={now.y - l.h / 2}
              width={l.w}
              height={l.h}
              rx={10}
              data-testid={`world-label-${l.kind}-${l.slot}`}
              {...handle(was, `The lettering “${l.lines.join(' ')}”`)}
            />
          );
        })}
      {things &&
        map.landmarks.map((l, i) => {
          const was: Held = { what: 'landmark', i, x: l.x, y: l.y };
          const now = where(was);
          const k = landmarkScale(l);
          // A name alone is as wide as its letters, about where it is put; anything else stands on its place.
          const room = landmarkRoom(l);
          const [w, h, top] =
            l.kind === 'name'
              ? [Math.max(60, l.name.length * 17 * k + 24), 40 * k, 20 * k]
              : room
                ? [Math.max(30, room[0] * k), Math.max(30, room[1] * k), Math.max(26, room[1] * k * 0.94)]
                : [116 * k, 122 * k, 108 * k];
          return (
            <rect
              key={`m${i}`}
              x={now.x - w / 2}
              y={now.y - top}
              width={w}
              height={h}
              rx={12}
              data-testid={`world-landmark-${i}`}
              {...handle(was, `${l.name || LANDMARK_LABELS[l.kind]}, a landmark`)}
            />
          );
        })}
      {things &&
        map.towns.map((t, i) => {
          const was: Held = { what: 'town', i, x: t.x, y: t.y };
          const now = where(was);
          // As large as it is drawn: a great place is the size of its picture.
          const f = townFigure(t, map.fine);
          return (
            <rect
              key={`t${i}`}
              x={now.x - f.wide / 2 - 2}
              y={now.y - (t.y - f.top) - 2}
              width={f.wide + 4}
              height={f.bottom - f.top + 8}
              rx={12}
              data-testid={`world-town-${i}`}
              {...handle(was, `${t.name}, ${t.capital ? 'a chief city' : 'a town'}`)}
            />
          );
        })}
    </svg>
  );
}
