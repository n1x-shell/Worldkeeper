/**
 * A world map changed by hand (1.1.2). The first change fixes every city and every piece of lettering where the map
 * put it, and writes down every name, so that nothing moves that the GM did not move. After that: a city or a piece of
 * lettering is put somewhere else; land, heights, woods and realms are painted with a brush; a lesser town is added
 * or taken away. Each of these gives a new set of choices; the map is made from them as it always is.
 */
import {
  BRUSHES,
  LANDMARKS,
  LANDMARK_SIZES,
  MOST_LANDMARKS,
  MOST_REALMS,
  MOST_STROKES,
  MOST_TOWNS,
  NAME_LENGTH,
  SHEET,
  type Brush,
  type Label,
  type Landmark,
  type LandmarkKind,
  type LandmarkSize,
  type Pt,
  type Stroke,
  type WorldChanges,
  type WorldMap,
  type WorldNames,
  type WorldSettings,
} from './model.js';
import { makeWorld } from './make.js';

const inSheet = (x: number, y: number): Pt => [Math.round(Math.max(20, Math.min(SHEET.w - 20, x))), Math.round(Math.max(20, Math.min(SHEET.h - 20, y)))];
const title = (text: string) => text.toLowerCase().replace(/(^|[\s-])\S/g, (c) => c.toUpperCase());

export const BRUSH_SIZES = { small: 30, medium: 60, large: 110 } as const;

/** Changes by hand read back from where they were remembered: as they were if they make sense, or nothing. */
export function soundChanges(v: unknown): WorldChanges | undefined {
  const c = v as Partial<WorldChanges> | null | undefined;
  if (!c || !Array.isArray(c.towns) || !Array.isArray(c.labels) || !Array.isArray(c.strokes)) return undefined;
  const at = (p: { x?: unknown; y?: unknown } | null) => !!p && typeof p.x === 'number' && typeof p.y === 'number' && p.x >= 0 && p.x <= SHEET.w && p.y >= 0 && p.y <= SHEET.h;
  const capitals = c.towns.filter((t) => t.capital).length;
  if (!c.towns.every(at) || capitals < 1 || capitals > MOST_REALMS || c.towns.length - capitals > MOST_TOWNS) return undefined;
  if (c.labels.length > MOST_REALMS + 4 || !c.labels.every((l) => at(l) && ['realm', 'land', 'sea'].includes(l.kind) && Number.isInteger(l.slot) && l.slot >= 0 && l.slot < MOST_REALMS))
    return undefined;
  if (
    c.strokes.length > MOST_STROKES ||
    !c.strokes.every(
      (s) => at(s) && typeof s.r === 'number' && s.r >= 10 && s.r <= 200 && BRUSHES.includes(s.what) && (s.realm === undefined || (Number.isInteger(s.realm) && s.realm >= 0 && s.realm < MOST_REALMS)),
    )
  )
    return undefined;
  const marks = c.landmarks ?? [];
  if (
    !Array.isArray(marks) ||
    marks.length > MOST_LANDMARKS ||
    !marks.every((l) => at(l) && LANDMARKS.includes(l.kind) && typeof l.name === 'string' && l.name.length <= NAME_LENGTH && (l.size === undefined || l.size in LANDMARK_SIZES))
  )
    return undefined;
  return {
    towns: c.towns.map((t) => ({ x: t.x, y: t.y, capital: !!t.capital })),
    labels: c.labels.map((l) => ({ kind: l.kind, slot: l.slot, x: l.x, y: l.y })),
    strokes: c.strokes.map((s) => ({ x: s.x, y: s.y, r: s.r, what: s.what, ...(s.realm === undefined ? {} : { realm: s.realm }) })),
    ...(marks.length ? { landmarks: marks.map((l) => sized({ kind: l.kind, x: l.x, y: l.y, name: l.name }, l.size)) } : {}),
  };
}

/** Whether a place on the sheet is land: inside an odd number of shores. */
export function onLand(map: WorldMap, x: number, y: number): boolean {
  let inside = false;
  for (const ring of map.coast)
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [a, b] = [ring[i], ring[j]];
      if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
    }
  return inside;
}

/**
 * The same map, as one changed by hand: every city and piece of lettering fixed where it is, and every name written
 * down. Choices already changed by hand are returned as they are.
 */
export function byHand(settings: WorldSettings): WorldSettings {
  if (settings.changes) return settings;
  const map = makeWorld(settings);
  const said = (kind: Label['kind'], slot: number) => title(map.labels.find((l) => l.kind === kind && l.slot === slot)?.lines.join(' ') ?? '');
  const lands = Math.max(0, ...map.labels.filter((l) => l.kind === 'land').map((l) => l.slot + 1));
  const realms = map.towns.filter((t) => t.capital).length;
  const names: WorldNames = {
    lands: Array.from({ length: lands }, (_, i) => settings.names?.lands[i]?.trim() || said('land', i)),
    realms: Array.from({ length: realms }, (_, i) => settings.names?.realms[i]?.trim() || said('realm', i)),
    towns: map.towns.map((t) => t.name),
    sea: settings.names?.sea.trim() || said('sea', 0),
  };
  const changes: WorldChanges = {
    towns: map.towns.map((t) => ({ x: t.x, y: t.y, capital: t.capital })),
    labels: map.labels.map((l) => ({ kind: l.kind, slot: l.slot, x: l.x, y: l.y })),
    strokes: [],
  };
  return { ...settings, realms, towns: map.towns.length - realms, names, changes };
}

const changed = (settings: WorldSettings, change: (c: WorldChanges) => WorldChanges): WorldSettings => {
  const s = byHand(settings);
  return { ...s, changes: change(s.changes!) };
};

/** Put a city somewhere else. Its realm's ground goes with a chief city. */
export function moveTown(settings: WorldSettings, i: number, x: number, y: number): WorldSettings {
  const [px, py] = inSheet(x, y);
  return changed(settings, (c) => ({ ...c, towns: c.towns.map((t, k) => (k === i ? { ...t, x: px, y: py } : t)) }));
}
/** Put a piece of lettering somewhere else. */
export function moveLabel(settings: WorldSettings, kind: Label['kind'], slot: number, x: number, y: number): WorldSettings {
  const [px, py] = inSheet(x, y);
  return changed(settings, (c) => ({ ...c, labels: c.labels.map((l) => (l.kind === kind && l.slot === slot ? { ...l, x: px, y: py } : l)) }));
}

/** The touches of a brush along a line drawn with it: close enough together to run into one another. */
export function brushed(path: Pt[], r: number, what: Brush, realm?: number): Stroke[] {
  const out: Stroke[] = [];
  let last: Pt | null = null;
  for (const [x, y] of path) {
    if (last && Math.hypot(x - last[0], y - last[1]) < r * 0.5) continue;
    last = [x, y];
    out.push({ x: Math.round(x), y: Math.round(y), r, what, ...(what === 'realm' ? { realm } : {}) });
  }
  return out;
}
/** Paint with a brush. When there are too many touches to keep, the oldest are dropped. */
export function paint(settings: WorldSettings, strokes: Stroke[]): WorldSettings {
  return changed(settings, (c) => ({ ...c, strokes: [...c.strokes, ...strokes].slice(-MOST_STROKES) }));
}

/** A lesser town more, where the GM puts it, by the name given. Null if the sheet has all the towns it takes. */
export function addTown(settings: WorldSettings, x: number, y: number, name: string): WorldSettings | null {
  const s = byHand(settings);
  if (s.towns >= MOST_TOWNS) return null;
  const [px, py] = inSheet(x, y);
  const names = s.names!;
  return {
    ...s,
    towns: s.towns + 1,
    names: { ...names, towns: [...names.towns, name.trim().slice(0, NAME_LENGTH)] },
    changes: { ...s.changes!, towns: [...s.changes!.towns, { x: px, y: py, capital: false }] },
  };
}
/** A lesser town taken away. A realm's chief city stays: null for one of those. */
export function removeTown(settings: WorldSettings, i: number): WorldSettings | null {
  const s = byHand(settings);
  const town = s.changes!.towns[i];
  if (!town || town.capital) return null;
  const names = s.names!;
  return { ...s, towns: s.towns - 1, names: { ...names, towns: names.towns.filter((_, k) => k !== i) }, changes: { ...s.changes!, towns: s.changes!.towns.filter((_, k) => k !== i) } };
}
/** A landmark put on the map. Null if the sheet has all the landmarks it takes. */
/** A landmark that says its size only when it is not the middling one. */
const sized = (l: Landmark, size: LandmarkSize | undefined): Landmark => (size && size !== 'medium' ? { ...l, size } : l);
export function addLandmark(settings: WorldSettings, kind: LandmarkKind, x: number, y: number, name = '', size?: LandmarkSize): WorldSettings | null {
  const s = byHand(settings);
  const marks = s.changes!.landmarks ?? [];
  if (marks.length >= MOST_LANDMARKS) return null;
  const [px, py] = inSheet(x, y);
  return { ...s, changes: { ...s.changes!, landmarks: [...marks, sized({ kind, x: px, y: py, name: name.trim().slice(0, NAME_LENGTH) }, size)] } };
}
/** A landmark changed: put somewhere else, called something else, made another kind of thing, or drawn larger or smaller. */
export function changeLandmark(settings: WorldSettings, i: number, change: Partial<Landmark>): WorldSettings {
  return changed(settings, (c) => ({
    ...c,
    landmarks: (c.landmarks ?? []).map((l, k) => {
      if (k !== i) return l;
      const [x, y] = inSheet(change.x ?? l.x, change.y ?? l.y);
      return sized({ kind: change.kind ?? l.kind, x, y, name: (change.name ?? l.name).slice(0, NAME_LENGTH) }, change.size ?? l.size);
    }),
  }));
}
/** Every landmark drawn at one size. */
export function sizeLandmarks(settings: WorldSettings, size: LandmarkSize): WorldSettings {
  return changed(settings, (c) => ({ ...c, landmarks: (c.landmarks ?? []).map(({ size: _was, ...l }) => sized(l, size)) }));
}
/** A landmark taken off the map. */
export function removeLandmark(settings: WorldSettings, i: number): WorldSettings {
  return changed(settings, (c) => ({ ...c, landmarks: (c.landmarks ?? []).filter((_, k) => k !== i) }));
}
/** The choices as they were before anything was changed by hand: the names stay, the rest is as the map makes it. */
export function fromChoices(settings: WorldSettings): WorldSettings {
  const { changes: _gone, ...rest } = settings;
  return rest;
}
