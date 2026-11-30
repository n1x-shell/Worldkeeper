/**
 * A world map changed by hand (1.1.2): the tools above the sheet, and what lies over the sheet while one of them is in
 * hand. Cities and lettering are moved by dragging, or with the arrow keys; land, heights, woods and realms are painted
 * with a brush; a lesser town is put down or taken away. What is done here is told to the page, which makes the map again.
 */
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Brush as BrushIcon, Hand, Landmark as LandmarkIcon, MapPinMinus, MapPinPlus, Redo2, Undo2 } from 'lucide-react';
import {
  BRUSHES,
  BRUSH_SIZES,
  LANDMARKS,
  LANDMARK_LABELS,
  LANDMARK_SIZES,
  SHEET,
  landmarkScale,
  brushed,
  type Brush,
  type Label,
  type LandmarkKind,
  type LandmarkSize,
  type Pt,
  type Stroke,
  type WorldMap,
} from '@shared/world/index';

export type HandTool = 'none' | 'move' | 'add' | 'landmark' | 'remove' | Brush;
export type BrushSize = keyof typeof BRUSH_SIZES;
const BRUSH_WORDS: Record<Brush, string> = { land: 'Land', sea: 'Sea', high: 'Mountains', low: 'Lowland', wood: 'Woods', clear: 'Open ground', realm: 'A region’s ground' };
const TOOL_SAYS: Record<HandTool, string> = {
  none: 'Pick a tool to change the map by hand. Until you do, the map is as the choices make it.',
  move: 'Drag a city, a landmark or a piece of lettering to where it should be. With the keyboard: Tab to one, then the arrow keys (Shift for longer steps).',
  add: 'Click where the new town should stand. It is given a name; change it under Names.',
  landmark: 'Click where the landmark should stand: on land, at the shore or out at sea. Name it under Names, where it can also be made one of your records.',
  remove: 'Click the town or the landmark to take away. A region’s chief city stays: move it instead.',
  land: 'Draw over the sea to raise land from it.',
  sea: 'Draw over land to sink it under the sea. A city left in the sea stays until you move it.',
  high: 'Draw over land to raise mountains and hills.',
  low: 'Draw over heights to level them.',
  wood: 'Draw over land to grow woods on it.',
  clear: 'Draw over woods to clear them.',
  realm: 'Draw over land to give it to the region chosen.',
};
const isBrush = (tool: HandTool): tool is Brush => (BRUSHES as readonly string[]).includes(tool);
const SIZE_WORDS: Record<BrushSize, string> = { small: 'Small', medium: 'Medium', large: 'Large' };

export function WorldHandTools(props: {
  tool: HandTool;
  setTool: (tool: HandTool) => void;
  size: BrushSize;
  setSize: (size: BrushSize) => void;
  realm: number;
  setRealm: (realm: number) => void;
  realms: string[];
  mark: LandmarkKind;
  setMark: (mark: LandmarkKind) => void;
  markSize: LandmarkSize;
  setMarkSize: (size: LandmarkSize) => void;
  undo?: () => void;
  redo?: () => void;
}) {
  const { tool, setTool } = props;
  const pick = (t: HandTool, label: string, icon?: React.ReactNode) => (
    <button
      key={t}
      type="button"
      className={`chip ${tool === t ? 'border-gold text-gold' : 'border-line'}`}
      aria-pressed={tool === t}
      onClick={() => setTool(tool === t ? 'none' : t)}
      data-testid={`world-tool-${t}`}
    >
      {icon} {label}
    </button>
  );
  return (
    <div className="mb-2 space-y-2" data-testid="world-tools">
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Change the map by hand">
        {pick('move', 'Move', <Hand size={13} />)}
        <span className="mx-1 inline-flex items-center gap-1 text-xs text-dim">
          <BrushIcon size={13} /> Paint
        </span>
        {BRUSHES.map((b) => pick(b, BRUSH_WORDS[b]))}
        <span className="mx-1 h-4 border-l border-line" />
        {pick('add', 'Add a town', <MapPinPlus size={13} />)}
        {pick('landmark', 'Add a landmark', <LandmarkIcon size={13} />)}
        {pick('remove', 'Take away', <MapPinMinus size={13} />)}
        <span className="mx-1 h-4 border-l border-line" />
        <button type="button" className="chip border-line" disabled={!props.undo} onClick={props.undo} data-testid="world-undo">
          <Undo2 size={13} /> Undo
        </button>
        <button type="button" className="chip border-line" disabled={!props.redo} onClick={props.redo} data-testid="world-redo">
          <Redo2 size={13} /> Redo
        </button>
      </div>
      {tool === 'landmark' && (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <label className="inline-flex items-center gap-2">
            <span className="text-dim">Landmark</span>
            <select className="input w-56" value={props.mark} onChange={(e) => props.setMark(e.target.value as LandmarkKind)} data-testid="world-landmark-kind">
              {LANDMARKS.map((k) => (
                <option key={k} value={k}>
                  {LANDMARK_LABELS[k]}
                </option>
              ))}
            </select>
          </label>
          <label className="inline-flex items-center gap-2">
            <span className="text-dim">Size</span>
            <select className="input w-28" value={props.markSize} onChange={(e) => props.setMarkSize(e.target.value as LandmarkSize)} data-testid="world-landmark-size">
              {(Object.keys(LANDMARK_SIZES) as LandmarkSize[]).map((z) => (
                <option key={z} value={z}>
                  {SIZE_WORDS[z]}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      {isBrush(tool) && (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <label className="inline-flex items-center gap-2">
            <span className="text-dim">Brush</span>
            <select className="input w-28" value={props.size} onChange={(e) => props.setSize(e.target.value as BrushSize)}>
              {(Object.keys(BRUSH_SIZES) as BrushSize[]).map((s) => (
                <option key={s} value={s}>
                  {SIZE_WORDS[s]}
                </option>
              ))}
            </select>
          </label>
          {tool === 'realm' && (
            <label className="inline-flex items-center gap-2">
              <span className="text-dim">Region</span>
              <select className="input w-56" value={props.realm} onChange={(e) => props.setRealm(Number(e.target.value))} data-testid="world-brush-realm">
                {props.realms.map((name, k) => (
                  <option key={k} value={k}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <span className="text-xs text-dim">Painting needs a mouse, a pen or a finger.</span>
        </div>
      )}
      <p className="text-xs text-dim" data-testid="world-tool-says">
        {TOOL_SAYS[tool]}
      </p>
    </div>
  );
}

type Held = { what: 'town' | 'landmark'; i: number; x: number; y: number } | { what: 'label'; kind: Label['kind']; slot: number; x: number; y: number };
const INK = '#7a1414';

/** What lies over the sheet while a tool is in hand. It is as large as the sheet, and measures in the sheet's own units. */
export function WorldHandOverlay(props: {
  map: WorldMap;
  tool: HandTool;
  size: BrushSize;
  realm: number;
  onMoveTown: (i: number, x: number, y: number) => void;
  onMoveLabel: (kind: Label['kind'], slot: number, x: number, y: number) => void;
  onPaint: (strokes: Stroke[]) => void;
  onAdd: (x: number, y: number) => void;
  onRemove: (i: number) => void;
  onMoveLandmark: (i: number, x: number, y: number) => void;
  onAddLandmark: (x: number, y: number) => void;
  onRemoveLandmark: (i: number) => void;
}) {
  const { map, tool } = props;
  const sheet = useRef<SVGSVGElement>(null);
  const [held, setHeld] = useState<Held | null>(null);
  const grip = useRef<Pt>([0, 0]);
  const [path, setPath] = useState<Pt[] | null>(null);
  const [over, setOver] = useState<Pt | null>(null);
  const at = (e: { clientX: number; clientY: number }): Pt => {
    const box = sheet.current!.getBoundingClientRect();
    return [((e.clientX - box.left) / box.width) * SHEET.w, ((e.clientY - box.top) / box.height) * SHEET.h];
  };
  const r = BRUSH_SIZES[props.size];
  const same = (h: Held | null, o: Held) => !!h && h.what === o.what && (h.what !== 'label' ? h.i === (o as typeof h).i : h.kind === (o as typeof h).kind && h.slot === (o as typeof h).slot);
  const put = (h: Held) => (h.what === 'label' ? props.onMoveLabel(h.kind, h.slot, h.x, h.y) : h.what === 'town' ? props.onMoveTown(h.i, h.x, h.y) : props.onMoveLandmark(h.i, h.x, h.y));
  const done = (was: Held) => {
    if (!same(held, was)) return;
    if (held!.x !== was.x || held!.y !== was.y) put(held!);
    setHeld(null);
  };
  /** What a thing that can be moved answers to: a drag, or the arrow keys. `was` is where it is on the map now. */
  const movable = (was: Held) => ({
    tabIndex: 0,
    role: 'button',
    'aria-roledescription': 'movable',
    style: { cursor: same(held, was) ? 'grabbing' : 'grab', outlineColor: INK },
    onPointerDown: (e: PointerEvent<SVGElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      const [x, y] = at(e);
      grip.current = [was.x - x, was.y - y];
      setHeld(was);
    },
    onPointerMove: (e: PointerEvent<SVGElement>) => {
      if (!same(held, was) || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
      const [x, y] = at(e);
      setHeld({ ...was, x: Math.round(x + grip.current[0]), y: Math.round(y + grip.current[1]) });
    },
    onPointerUp: () => done(was),
    onPointerCancel: () => setHeld(null),
    onKeyDown: (e: KeyboardEvent<SVGElement>) => {
      const way: Record<string, Pt> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      const d = way[e.key];
      if (!d) return;
      e.preventDefault();
      const from = same(held, was) ? held! : was;
      const far = e.shiftKey ? 40 : 8;
      setHeld({ ...was, x: Math.max(20, Math.min(SHEET.w - 20, from.x + d[0] * far)), y: Math.max(20, Math.min(SHEET.h - 20, from.y + d[1] * far)) });
    },
    onKeyUp: (e: KeyboardEvent<SVGElement>) => e.key.startsWith('Arrow') && done(was),
    onBlur: () => done(was),
  });
  const where = (was: Held): Held => (held && same(held, was) ? { ...was, x: held.x, y: held.y } : was);

  return (
    <svg
      ref={sheet}
      viewBox={`0 0 ${SHEET.w} ${SHEET.h}`}
      className="absolute inset-0 h-full w-full touch-none select-none"
      style={{ cursor: isBrush(tool) || tool === 'add' || tool === 'landmark' ? 'crosshair' : undefined }}
      data-testid="world-hand"
      onPointerDown={(e) => {
        if (tool === 'add') props.onAdd(...at(e));
        if (tool === 'landmark') props.onAddLandmark(...at(e));
        if (!isBrush(tool)) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        setPath([at(e)]);
      }}
      onPointerMove={(e) => {
        if (!isBrush(tool)) return;
        const p = at(e);
        setOver(p);
        if (path) setPath([...path, p]);
      }}
      onPointerLeave={() => setOver(null)}
      onPointerUp={() => {
        if (!path || !isBrush(tool)) return;
        props.onPaint(brushed(path, r, tool, props.realm));
        setPath(null);
      }}
      onPointerCancel={() => setPath(null)}
    >
      {isBrush(tool) && (
        <g pointerEvents="none">
          {path && brushed(path, r, tool).map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={r} fill={INK} opacity={0.18} />)}
          {over && <circle cx={over[0]} cy={over[1]} r={r} fill="none" stroke={INK} strokeWidth={3} strokeDasharray="10 8" />}
        </g>
      )}
      {tool === 'move' &&
        map.labels.map((l) => {
          const was: Held = { what: 'label', kind: l.kind, slot: l.slot, x: l.x, y: l.y };
          const now = where(was);
          return (
            <rect
              key={`${l.kind}${l.slot}`}
              x={now.x - l.w / 2}
              y={now.y - l.h / 2}
              width={l.w}
              height={l.h}
              rx={10}
              fill={INK}
              fillOpacity={same(held, was) ? 0.22 : 0.06}
              stroke={INK}
              strokeWidth={2.5}
              strokeDasharray="12 8"
              aria-label={`The lettering “${l.lines.join(' ')}”. Arrow keys move it.`}
              data-testid={`world-label-${l.kind}-${l.slot}`}
              {...movable(was)}
            />
          );
        })}
      {(tool === 'move' || tool === 'remove') &&
        map.landmarks.map((l, i) => {
          const was: Held = { what: 'landmark', i, x: l.x, y: l.y };
          const now = where(was);
          const called = l.name || LANDMARK_LABELS[l.kind];
          const k = landmarkScale(l);
          const frame = { x: now.x - 58 * k, y: now.y - 108 * k, width: 116 * k, height: 122 * k, rx: 12, fill: INK, fillOpacity: same(held, was) ? 0.25 : 0.08, stroke: INK, strokeWidth: 3 };
          if (tool === 'move') return <rect key={`m${i}`} {...frame} aria-label={`${called}, a landmark. Arrow keys move it.`} data-testid={`world-landmark-${i}`} {...movable(was)} />;
          return (
            <rect
              key={`m${i}`}
              {...frame}
              tabIndex={0}
              role="button"
              aria-label={`Take ${called} away`}
              style={{ cursor: 'pointer', outlineColor: INK }}
              data-testid={`world-landmark-${i}`}
              onClick={() => props.onRemoveLandmark(i)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                e.preventDefault();
                props.onRemoveLandmark(i);
              }}
            />
          );
        })}
      {(tool === 'move' || tool === 'remove') &&
        map.towns.map((t, i) => {
          const was: Held = { what: 'town', i, x: t.x, y: t.y };
          const now = where(was);
          const shape = { cx: now.x, cy: now.y, r: 24, fill: INK, fillOpacity: same(held, was) ? 0.35 : 0.12, stroke: INK, strokeWidth: 3 };
          if (tool === 'move')
            return <circle key={i} {...shape} aria-label={`${t.name}, ${t.capital ? 'a chief city' : 'a town'}. Arrow keys move it.`} data-testid={`world-town-${i}`} {...movable(was)} />;
          return (
            <circle
              key={i}
              {...shape}
              strokeDasharray={t.capital ? '4 6' : undefined}
              tabIndex={0}
              role="button"
              aria-label={t.capital ? `${t.name}, a chief city: it stays` : `Take ${t.name} away`}
              style={{ cursor: t.capital ? 'not-allowed' : 'pointer', outlineColor: INK }}
              data-testid={`world-town-${i}`}
              onClick={() => props.onRemove(i)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                e.preventDefault();
                props.onRemove(i);
              }}
            />
          );
        })}
    </svg>
  );
}
